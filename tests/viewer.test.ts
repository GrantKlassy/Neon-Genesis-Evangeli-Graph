import { expect, it } from "vitest";
import { settle } from "../scripts/layout.ts";
import { findNodes, makeModel } from "../web/model.ts";
import { dataset, full } from "./fixtures.ts";

it("keeps a separate 3D position and searchable name for every graph node", async () => {
  const graph = dataset();
  const before = graph.export();
  const positions = await settle(graph);
  expect(graph.export()).toEqual(before);
  expect(Object.keys(positions).sort()).toEqual(graph.nodes().sort());
  for (const position of Object.values(positions)) {
    expect(position).toHaveLength(3);
    expect(position.every(Number.isFinite)).toBe(true);
  }
  expect(new Set(Object.values(positions).map(p => p[2])).size).toBeGreaterThan(1);
  const { nodes } = makeModel(full(), positions);
  for (const n of nodes) {
    expect(n.color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(n.degree).toBe(graph.degree(n.key));
    expect(findNodes(nodes, n.displayName)[0]?.key).toBe(n.key);
  }
  expect(findNodes(nodes, "third child")[0]?.key).toBe("char_shinji");
  expect(findNodes(nodes, "Unit 01")[0]?.key).toBe("eva_unit01");
});
