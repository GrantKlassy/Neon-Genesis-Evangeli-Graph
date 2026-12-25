import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls, CameraControlsImpl } from "@react-three/drei/core/CameraControls.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Color, InstancedMesh, Matrix4, Vector3, type WebGLRenderer } from "three";
import { WebGPURenderer } from "three/webgpu";
import { useGraph, type Item, type Model } from "./model.ts";
import { anchor } from "./presentation.ts";
import { Icon } from "./Icon.tsx";

const { ACTION } = CameraControlsImpl;
const mouseButtons = { left: ACTION.ROTATE, middle: ACTION.ZOOM, right: ACTION.NONE, wheel: ACTION.NONE };
const touches = { one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_ZOOM, three: ACTION.NONE };

async function createRenderer(canvas: EventTarget, forceWebGL: boolean, fallback: () => void) {
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("Expected a canvas element");
  const renderer = new WebGPURenderer({
    canvas, alpha: true, antialias: true,
    forceWebGL: forceWebGL || !navigator.gpu,
  });
  await renderer.init();

  const gpu = "isWebGPUBackend" in renderer.backend;
  if (gpu) renderer.onDeviceLost = fallback;
  canvas.dataset["backend"] = gpu ? "webgpu" : "webgl2";
  // Fiber's renderer factory type still names the legacy WebGL renderer.
  return renderer as unknown as WebGLRenderer;
}

function place(nodes: Item[], width: number, height: number) {
  const portrait = height > width * 1.1;
  const w = Math.min(width * (portrait ? 0.89 : 0.79), height * 1.48);
  const h = Math.min(height * (portrait ? 0.78 : 0.8), w * (portrait ? 1.78 : 0.86));
  const scale = Math.max(0.54, Math.min(1.32, Math.sqrt(w * h / 700000)));
  return nodes.map(node => {
    const [x, y, z] = node.coords;
    const position = new Vector3((portrait ? -y : x) * w, (portrait ? x : y) * h, z * Math.min(w, h) * 0.88);
    const radius = node.radius * scale;
    return { ...node, position, radius };
  });
}

type Placed = ReturnType<typeof place>;
type Box = { left: number; top: number; right: number; bottom: number };

function Labels({ points, container, active }: {
  points: Placed; container: HTMLDivElement; active: Set<string> | null;
}) {
  const { hover, selected } = useGraph();
  const labels = useMemo(() => Array.from(container.querySelectorAll<HTMLButtonElement>(".point")), [container]);
  const small = useThree(s => s.size.width < 700);
  const widths = useRef<number[]>([]);
  useLayoutEffect(() => {
    const texts = labels.map(el => el.querySelector("span")!);
    for (const text of texts) text.hidden = false;
    widths.current = texts.map(text => text.offsetWidth);
  }, [labels, small]);
  const projected = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size: { width, height } }) => {
    camera.updateMatrixWorld();
    const boxes: Box[] = [
      { left: width - 100, top: 0, right: width, bottom: 100 },
      { left: width - 100, top: height - 180, right: width, bottom: height },
    ];
    const candidates = points.map((point, i) => {
      projected.copy(point.position).project(camera);
      const x = (projected.x + 1) * width / 2;
      const y = (1 - projected.y) * height / 2;
      const r = point.radius * camera.zoom;
      const el = labels[i]!;
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
      el.style.zIndex = point.key === anchor ? "2000" : String(Math.round(1000 - 500 * projected.z));
      el.style.setProperty("--r", `${r}px`);
      boxes.push({ left: x - r, top: y - r, right: x + r, bottom: y + r });
      return { x, y, r, el, point, width: widths.current[i]!, index: boxes.length - 1 };
    });
    let remaining = Math.floor((small ? 4 : 8) * camera.zoom);
    const rank = (key: string) => key === selected ? 2 : key === hover ? 1 : 0;
    const score = (p: Item) => rank(p.key) * 100 + (p.key === anchor ? 50 : 0)
      + (p.kind === "character" && p.tags?.some(tag => tag.id === "child") ? 4 : 0) + p.degree + p.radius;
    candidates.sort((a, b) => score(b.point) - score(a.point));
    for (const { x, y, r, el, point, width: labelWidth, index } of candidates) {
      const text = el.firstElementChild as HTMLSpanElement;
      text.hidden = true;
      const priority = rank(point.key) > 0;
      if (!priority && (remaining < 1 || (active && !active.has(point.key)))) continue;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const padding = point.key === selected ? r * 1.2 + 12 : r + 7;
      const offsets = [
        [-labelWidth / 2, padding], [-labelWidth / 2, -padding - 18],
        [padding, -9], [-padding - labelWidth, -9],
      ] as const;
      for (const [dx, dy] of offsets) {
        const left = x + dx, top = y + dy, right = left + labelWidth, bottom = top + 18;
        if (left < 6 || right > width - 6 || top < 65 || bottom > height - 24) continue;
        if (!priority && boxes.some((b, j) => j !== index &&
          left < b.right + 6 && right > b.left - 6 && top < b.bottom + 4 && bottom > b.top - 4)) continue;
        text.style.transform = `translate(${dx}px,${dy}px)`;
        text.hidden = false;
        boxes.push({ left, top, right, bottom });
        remaining--;
        break;
      }
    }
  });
  return null;
}

function Network({ model, container, controls }: {
  model: Model; container: HTMLDivElement; controls: RefObject<CameraControls | null>;
}) {
  const { selected, hover } = useGraph();
  const { width, height } = useThree(s => s.size);
  const mesh = useRef<InstancedMesh>(null);
  const points = useMemo(() => place(model.nodes, width, height), [model, width, height]);
  const byId = useMemo(() => new Map(points.map(p => [p.key, p])), [points]);
  const center = byId.get(anchor)!;
  const orbiting = useMemo(() => points.filter(p => p.key !== anchor), [points]);
  const focus = selected ?? hover;
  const active = useMemo(() => {
    if (focus) return new Set([focus, ...model.graph.neighbors(focus)]);
    return null;
  }, [model, focus]);
  const segments = useMemo(() => {
    const base: number[] = [], highlighted: number[] = [];
    model.graph.forEachEdge((_, _attr, a, b) => {
      const match = a === focus || b === focus;
      const target = match ? highlighted : base;
      target.push(...byId.get(a)!.position.toArray(), ...byId.get(b)!.position.toArray());
    });
    return [new Float32Array(base), new Float32Array(highlighted)];
  }, [model, byId, focus]);

  useLayoutEffect(() => {
    const spheres = mesh.current!;
    const matrix = new Matrix4();
    orbiting.forEach(({ key, position, radius, color }, i) => {
      const r = radius * (key === selected ? 1.2 : 1);
      spheres.setMatrixAt(i, matrix.makeScale(r, r, r).setPosition(position));
      const dim = active && !active.has(key) && key !== hover;
      spheres.setColorAt(i, new Color(color).multiplyScalar(dim ? 0.105 : 1));
    });
    spheres.instanceMatrix.needsUpdate = true;
    if (spheres.instanceColor) spheres.instanceColor.needsUpdate = true;
    spheres.computeBoundingSphere();
  }, [orbiting, active, selected, hover]);

  const invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const ctrl = controls.current;
      if (!ctrl || !event.deltaY) return;
      // Browser pinch events use Ctrl + small pixel deltas. Bound large wheel steps
      // and add to the pending zoom so multiple inputs in one frame all count.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const delta = event.deltaY * unit * (event.ctrlKey ? 0.012 : 0.0035);
      void ctrl.zoom(ctrl.camera.zoom * Math.expm1(Math.max(-0.4, Math.min(0.4, -delta))), true);
      invalidate();
    }
    container.addEventListener("wheel", wheel, { passive: false });
    return () => container.removeEventListener("wheel", wheel);
  }, [container, controls, height, invalidate]);

  return <>
    <CameraControls ref={controls} domElement={container} minZoom={0.35} maxZoom={6}
      mouseButtons={mouseButtons} touches={touches} dollySpeed={2.4} smoothTime={0.09}
      draggingSmoothTime={0.025} onControlStart={() => useGraph.getState().highlight(null)} />
    <ambientLight intensity={1.5} />
    <directionalLight position={[-5, 7, 4]} intensity={2.45} />
    <directionalLight position={[3, -3, -4]} intensity={1.1} color="#d6dfff" />
    <instancedMesh ref={mesh} args={[undefined, undefined, orbiting.length]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhongMaterial shininess={38} specular="#666677" />
    </instancedMesh>
    {/* Keep the pivot visible and pickable even when a node passes in front of it. */}
    <mesh renderOrder={1} scale={center.radius * (selected === anchor ? 1.2 : 1)}>
      <sphereGeometry args={[1, 40, 32]} />
      <meshPhongMaterial color={center.color} shininess={38} specular="#666677" transparent depthTest={false} />
    </mesh>
    {segments.map((positions, i) => positions.length ? (
      <lineSegments key={i} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={i && focus ? byId.get(focus)!.accent : "#9098b6"} transparent
          opacity={i ? 0.85 : active ? 0.075 : 0.24} depthWrite={false} />
      </lineSegments>
    ) : null)}
    <Labels points={points} container={container} active={active} />
  </>;
}

export function Scene({ model }: { model: Model }) {
  const [fallback, setFallback] = useState(new URLSearchParams(location.search).get("backend") === "webgl2");
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const controls = useRef<CameraControls | null>(null);
  const start = useRef<[number, number] | null>(null);
  const { selected, hover, select, highlight } = useGraph();
  function zoom(factor: number) {
    const ctrl = controls.current;
    if (ctrl) void ctrl.zoom(ctrl.camera.zoom * (factor - 1), true);
  }
  function reset() {
    select(null);
    void controls.current?.reset(true);
  }
  return <>
    <div className="stage" ref={setContainer}
      onPointerDown={e => { start.current = e.isPrimary ? [e.clientX, e.clientY] : null; }}
      onClick={e => {
        const from = start.current;
        if (e.detail && (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5)) return;
        const key = (e.target as Element).closest<HTMLButtonElement>(".point")?.dataset["id"];
        select(key ?? null);
      }}>
      {container && <Canvas key={String(fallback)} orthographic camera={{ position: [0, 0, 3000], near: 1, far: 8000 }}
        dpr={[1, 2]} shadows={{ enabled: false }} flat gl={({ canvas }) => createRenderer(canvas, fallback, () => setFallback(true))} frameloop="demand">
        <Network model={model} controls={controls} container={container} />
      </Canvas>}
      <div className="labels">
        {model.nodes.map(n => <button type="button" className="point" data-id={n.key}
          key={n.key} aria-label={n.displayName} aria-pressed={n.key === selected}
          data-hover={hover === n.key} style={{ color: n.accent }}
          onPointerEnter={e => { if (!e.buttons && e.pointerType === "mouse") highlight(n.key); }}
          onPointerLeave={() => highlight(null)} onFocus={() => highlight(n.key)} onBlur={() => highlight(null)}>
          <span>{n.kind === "character" ? n.aliases?.[0] ?? n.displayName : n.displayName}</span>
        </button>)}
      </div>
    </div>
    <div className="zoom">
      <button aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.3)}><Icon name="plus" size={20} /></button>
      <button aria-label="Zoom out" title="Zoom out" onClick={() => zoom(1 / 1.3)}><Icon name="minus" size={20} /></button>
      <button aria-label="Reset view" title="Reset view" onClick={reset}><Icon name="fit" /></button>
    </div>
  </>;
}
