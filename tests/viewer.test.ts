import { expect, it } from "vitest";
import { settle } from "../scripts/layout.ts";
import { findNodes, makeModel } from "../web/model.ts";
import { dataset, full } from "./fixtures.ts";

it("keeps a separate 3D position and searchable name for every graph node", async () => {
  const graph = dataset();
  const before = graph.export();
  const positions = await settle(graph);
  expect(positions["char_shinji"]).toEqual([0, 0, 0]);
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

it("gives every character a distinct palette and scales by TV appearances alone", () => {
  const { nodes, byId } = makeModel(full(), {});
  const cast = nodes.filter(n => n.kind === "character");
  expect(cast.length).toBeGreaterThan(0);
  expect(new Set(cast.map(n => n.color)).size).toBe(cast.length);
  for (const character of cast) {
    expect(character.accent).toMatch(/^#[0-9a-f]{6}$/i);
    expect(character.radius).toBeGreaterThanOrEqual(6);
    for (const other of cast) {
      expect(Math.sign(character.radius - other.radius))
        .toBe(Math.sign(character.appearances.length - other.appearances.length));
    }
  }
  expect(byId.get("char_shinji")?.color).toBe("#3455db");
  expect(byId.get("char_asuka")?.color).toBe("#e32636");
  expect(byId.get("char_rei")?.color).toBe("#adb5bd");
});

it("uses two colors for every Eva and supports search by shortcode", () => {
  const { nodes, byId } = makeModel(full(), {});
  for (const node of nodes) {
    expect(findNodes(nodes, node.shortcode)[0]?.key).toBe(node.key);
    if (node.kind === "eva") {
      expect(node.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(node.accent).not.toBe(node.color);
    }
  }
  expect(byId.get("eva_unit01")).toMatchObject({ color: "#8245d9", accent: "#a0ff48" });
});
