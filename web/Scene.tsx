import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls, CameraControlsImpl } from "@react-three/drei/core/CameraControls.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Color, InstancedMesh, Matrix4, Vector3, type WebGLRenderer } from "three";
import { WebGPURenderer } from "three/webgpu";
import { useGraph, type Item, type Model } from "./model.ts";
import { anchor } from "./presentation.ts";
import { Icon } from "./Icon.tsx";

const cameraDistance = 3000;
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
  const scale = Math.max(0.61, Math.min(1.32, Math.sqrt(w * h / 700000)));
  const points = nodes.map(node => {
    const [x, y, z] = node.coords;
    const position = new Vector3((portrait ? -y : x) * w, (portrait ? x : y) * h, z * w);
    const radius = node.radius * scale;
    return { ...node, position, radius };
  });
  return { points, depth: w };
}

type Placed = ReturnType<typeof place>["points"];

function Labels({ points, container, active }: {
  points: Placed; container: HTMLDivElement; active: Set<string> | null;
}) {
  const { selected, hover } = useGraph();
  const labels = useMemo(() => Array.from(container.querySelectorAll<HTMLButtonElement>(".point"), el => ({
    el, text: el.querySelector("span")!, width: 0,
  })), [container]);
  useLayoutEffect(() => {
    // Measure once at a known font size. Fit the code to the sphere, not its larger hit target.
    for (const { text } of labels) text.style.fontSize = "16px";
    for (const label of labels) label.width = label.text.offsetWidth / 16;
  }, [labels]);

  const projected = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size: { width, height } }) => {
    camera.updateMatrixWorld();
    const centerZ = projected.set(0, 0, 0).project(camera).z;
    const circles = points.map((point, i) => {
      projected.copy(point.position).project(camera);
      const x = (projected.x + 1) * width / 2;
      const y = (1 - projected.y) * height / 2;
      const r = point.radius * camera.zoom * (point.key === selected ? 1.2 : 1);
      const z = point.key === anchor ? -Infinity : projected.z;
      const label = labels[i]!;
      label.el.style.transform = `translate3d(${x}px,${y}px,0)`;
      label.el.style.setProperty("--r", `${r}px`);
      return { x, y, z, r, label, key: point.key };
    }).sort((a, b) => a.z - b.z);

    for (const [i, { x, y, z, r, label, key }] of circles.entries()) {
      const { el, text } = label;
      el.style.zIndex = String(circles.length - i);
      const size = Math.min(17, r * 0.68, r * 1.68 / label.width);
      const dim = active && !active.has(key) && key !== hover;
      let show = key === anchor || (z <= centerZ && !dim && size >= 8);
      // HTML text has no depth buffer. Test its bounds against nearer spheres.
      for (let j = 0; show && j < i; j++) {
        const front = circles[j]!;
        const dx = Math.max(0, Math.abs(x - front.x) - size * label.width / 2);
        const dy = Math.max(0, Math.abs(y - front.y) - size / 2);
        if (dx * dx + dy * dy < front.r * front.r) show = false;
      }
      text.hidden = !show;
      if (show) text.style.fontSize = `${size}px`;
    }
  });
  return null;
}

// Latitude bands are part of the Eva sphere, so they turn and occlude with it.
function EvaBands({ point, scale, dim }: { point: Placed[number]; scale: number; dim: boolean }) {
  const accent = new Color(point.accent).multiplyScalar(dim ? 0.105 : 1);
  return <group position={point.position} rotation-z={-0.28} scale={scale}>
    {[0.65, Math.PI - 0.95].map(start => (
      <mesh key={start}>
        <sphereGeometry args={[1.004, 32, 6, 0, Math.PI * 2, start, 0.3]} />
        <meshPhongMaterial color={accent} shininess={24} />
      </mesh>
    ))}
  </group>;
}

function Network({ model, container, controls, autoRotate }: {
  autoRotate: boolean;
  model: Model; container: HTMLDivElement; controls: RefObject<CameraControls | null>;
}) {
  const { selected, hover } = useGraph();
  const { width, height } = useThree(s => s.size);
  const mesh = useRef<InstancedMesh>(null);
  const { points, depth } = useMemo(() => place(model.nodes, width, height), [model, width, height]);
  const byId = useMemo(() => new Map(points.map(p => [p.key, p])), [points]);
  const center = byId.get(anchor)!;
  const orbiting = useMemo(() => points.filter(p => p.key !== anchor), [points]);
  const units = useMemo(() => points.filter(p => p.kind === "eva"), [points]);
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
  const resumeAt = useRef(0);
  function deferOrbit() {
    resumeAt.current = performance.now() + 1600;
    invalidate();
  }
  useEffect(() => { invalidate(); }, [autoRotate, focus, invalidate]);
  // Run before Drei updates the camera. Stop requesting frames while inspecting a node.
  useFrame(({ camera }, delta) => {
    const ctrl = controls.current;
    if (!ctrl || !autoRotate || focus || camera.zoom > 1.001 || ctrl.currentAction !== ACTION.NONE) return;
    if (performance.now() >= resumeAt.current) ctrl.azimuthAngle -= Math.min(delta, 0.1) * 0.085;
    invalidate();
  }, -2);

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
      draggingSmoothTime={0.025} onControlEnd={deferOrbit} onTransitionStart={deferOrbit}
      onControlStart={() => useGraph.getState().highlight(null)} />
    <fog attach="fog" args={["#0d0f18", cameraDistance - 0.08 * depth, cameraDistance + 0.64 * depth]} />
    <ambientLight intensity={1.5} />
    <directionalLight position={[-5, 7, 4]} intensity={2.45} />
    <directionalLight position={[3, -3, -4]} intensity={1.1} color="#d6dfff" />
    <instancedMesh ref={mesh} args={[undefined, undefined, orbiting.length]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhongMaterial shininess={38} specular="#666677" />
    </instancedMesh>
    {units.map(p => <EvaBands key={p.key} point={p} scale={p.radius * (selected === p.key ? 1.2 : 1)}
      dim={!!active && !active.has(p.key) && hover !== p.key} />)}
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
  const [autoRotate, setAutoRotate] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const rotationLabel = autoRotate ? "Pause auto-rotation" : "Enable auto-rotation";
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
      {container && <Canvas key={String(fallback)} orthographic camera={{ position: [0, 0, cameraDistance], near: 1, far: 8000 }}
        dpr={[1, 2]} shadows={{ enabled: false }} flat gl={({ canvas }) => createRenderer(canvas, fallback, () => setFallback(true))} frameloop="demand">
        <Network autoRotate={autoRotate} model={model} controls={controls} container={container} />
      </Canvas>}
      <div className="labels">
        {model.nodes.map(n => <button type="button" className="point" data-id={n.key}
          key={n.key} aria-label={n.displayName} aria-pressed={n.key === selected}
          data-hover={hover === n.key} style={{ color: n.accent }}
          onPointerMove={e => { if (!e.buttons && e.pointerType === "mouse" && hover !== n.key) highlight(n.key); }}
          onPointerLeave={() => highlight(null)} onFocus={() => highlight(n.key)} onBlur={() => highlight(null)}>
          <span>{n.shortcode}</span>
        </button>)}
      </div>
    </div>
    <div className="zoom">
      <button aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.3)}><Icon name="plus" size={20} /></button>
      <button aria-label="Zoom out" title="Zoom out" onClick={() => zoom(1 / 1.3)}><Icon name="minus" size={20} /></button>
      <button aria-label={rotationLabel} title={rotationLabel} onClick={() => setAutoRotate(value => !value)}>
        <Icon name={autoRotate ? "pause" : "play"} />
      </button>
      <button aria-label="Reset view" title="Reset view" onClick={reset}><Icon name="fit" /></button>
    </div>
  </>;
}
