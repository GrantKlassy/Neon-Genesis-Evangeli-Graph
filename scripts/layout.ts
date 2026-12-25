// Settle the connected bodies once at build time. The browser only needs their
// final coordinates, and the canonical Graphology document stays layout-free.
import { writeFileSync } from "node:fs";
import RAPIER from "@dimforge/rapier3d-compat";
import { Vector3 } from "three";
import { formatIssue } from "../src/graph/index.ts";
import type { CanonGraph, NodeKind } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";
import { writeGraph } from "../src/io/write.ts";
import { anchor, nodeRadius } from "../web/presentation.ts";

const centers: Record<NodeKind, [number, number, number]> = {
  character: [-3, 1, 1], eva: [0, 0, 2], angel: [4, 1, 0], concept: [1, -2, -2],
  location: [0, 3, -1], family: [-4, 0, 0], organization: [-3, -2, 1], magi: [-5, -2, -1],
};

export async function settle(graph: CanonGraph) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const keys = graph.nodes().sort();
  const bodies = keys.map((key, i) => {
    const node = graph.getNodeAttributes(key);
    const home = new Vector3(...centers[node.kind]);
    const p = home.clone().add(new Vector3(Math.cos(i * 2.4), Math.sin(i * 2.4), Math.sin(i * 3.8)).multiplyScalar(3));
    const body = world.createRigidBody(key === anchor
      ? RAPIER.RigidBodyDesc.fixed()
      : RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).lockRotations().setLinearDamping(3));
    // Capsules extend along the initial line of sight, reserving space for
    // picking each sphere while letting the graph spread out in depth.
    const radius = 0.39 + nodeRadius(node, graph.degree(key)) * 0.025;
    world.createCollider(RAPIER.ColliderDesc.capsule(6, radius)
      .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }).setMass(1).setFriction(0), body);
    return { body, key, p, home, force: new Vector3() };
  });
  const byId = new Map(bodies.map(body => [body.key, body]));
  const links = graph.mapEdges((_key, _attr, a, b) => [byId.get(a)!, byId.get(b)!] as const);
  const delta = new Vector3();
  try {
    for (let step = 0; step < 320; step++) {
      for (const { p, body, home, force } of bodies) {
        p.copy(body.translation());
        force.subVectors(home, p);
        force.y -= p.y * 0.55;
        force.z -= p.z * 0.7;
      }
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i]!;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j]!;
          delta.subVectors(a.p, b.p);
          delta.z *= 0.42;
          delta.multiplyScalar(6 / Math.pow(1 + delta.lengthSq(), 1.5));
          a.force.add(delta);
          b.force.sub(delta);
        }
      }
      for (const [a, b] of links) {
        delta.subVectors(a.p, b.p);
        delta.multiplyScalar(0.44 * (1 - 2 / Math.max(0.01, delta.length())));
        a.force.sub(delta);
        b.force.add(delta);
      }
      for (const { body, force } of bodies) body.applyImpulse(force.multiplyScalar(world.timestep), true);
      world.step();
    }
    function normalize(axis: "x" | "y" | "z") {
      const values = bodies.map(({ body }) => body.translation()[axis]);
      // Scale symmetrically about the fixed body so the orbit target stays at (0, 0, 0).
      const extent = Math.max(...values.map(Math.abs)) || 1;
      return values.map(value => Number((value / (2 * extent)).toFixed(5)));
    }
    const x = normalize("x"), y = normalize("y"), z = normalize("z");
    const positions: Record<string, [number, number, number]> = {};
    keys.forEach((key, i) => { positions[key] = [x[i]!, y[i]!, z[i]!]; });
    return positions;
  } finally {
    world.free();
  }
}

if (import.meta.main) {
  const result = loadGraph();
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  writeGraph(result.graph, ".generated/graph.json");
  writeFileSync(".generated/positions.json", JSON.stringify(await settle(result.graph)));
}
