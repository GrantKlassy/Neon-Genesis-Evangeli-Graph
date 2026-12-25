import { describe, expect, it } from "vitest";
import { dataset } from "./fixtures.ts";

// These examples protect the interpretation of the source without freezing the
// live dataset. The release-specific, all-fields audit is npm run verify:migration.
const graph = dataset();

describe("compact graph migration", () => {
  it("preserves the source scope, identity vocabulary and per-instance spoiler gates", () => {
    expect(graph.getAttributes()).toMatchObject({
      id: "evangelion",
      source: "Neon Genesis Evangelion (TV, 1995) + End of Evangelion",
      schemaVersion: 4,
      tagDefinitions: { child: { id: "child", displayName: "Child" } },
    });
    expect(graph.getNodeAttributes("char_toji")).toMatchObject({
      aliases: expect.arrayContaining(["Fourth Child"]), evageeks: "https://wiki.evageeks.org/Toji_Suzuhara",
      revealedAt: { kind: "ep", episode: 3 },
      tags: expect.arrayContaining([{ id: "child", revealedAt: { kind: "ep", episode: 17 } }]),
    });
    expect(graph.getNodeAttributes("char_asuka")).toMatchObject({
      aliases: expect.arrayContaining(["Langley", "Soryu"]),
    });
  });

  it("uses article links and keeps the original directions", () => {
    graph.forEachNode((_, node) => {
      expect(node.evageeks).toMatch(/^https:\/\/wiki\.evageeks\.org\/\S+$/);
      expect(node).not.toHaveProperty("notes");
      expect(node).not.toHaveProperty("identity");
    });
    graph.forEachEdge((_, edge) => {
      expect(edge).not.toHaveProperty("notes");
      expect(edge).not.toHaveProperty("shortcodes");
    });
    expect(graph.getNodeAttribute("concept_lance_of_longinus", "evageeks")).toBe("https://wiki.evageeks.org/Lance_of_Longinus");
    expect(graph.getEdgeAttributes("eva_unit00--eliminated--angel_15_arael")).toMatchObject({
      revealedAt: { kind: "ep", episode: 22 }, evageeks: "https://wiki.evageeks.org/Arael",
    });
    expect(graph.hasDirectedEdge("angel_16_armisael", "eva_unit00")).toBe(true);
    expect(graph.hasDirectedEdge("eva_unit00", "angel_16_armisael")).toBe(true);
  });

  it("preserves the structural subgraphs, including the reoriented Magi pair and Eva roster", () => {
    expect(graph.isUndirected("magi_balthasar--magi_link--magi_melchior")).toBe(true);
    const angels = graph.filterNodes((_, node) => node.kind === "angel");
    expect(angels).toHaveLength(18);
    for (let i = 0; i <= 4; i++) {
      for (let j = i + 1; j <= 4; j++) {
        const key = `eva_unit0${i}--eva_peer--eva_unit0${j}`;
        expect(graph.isUndirected(key)).toBe(true);
        expect(graph.getEdgeAttribute(key, "kind")).toBe("peer");
      }
    }
    expect(graph.someUndirectedEdge("eva_mass_production", (_, edge) => edge.kind === "peer")).toBe(false);
  });

  it("keeps joint victories and overlapping allegiances as separate facts", () => {
    const team = graph.filterInEdges("angel_10_sahaquiel", (_, edge) => edge.kind === "eliminated");
    expect(team.map((key) => graph.source(key)).sort()).toEqual(["eva_unit00", "eva_unit01", "eva_unit02"]);
    const roles = graph.filterOutEdges("char_kaji", (_, edge) => edge.kind === "member_of");
    expect(roles.map((key) => graph.target(key)).sort()).toEqual(["org_japan_gov", "org_nerv", "org_seele"]);
  });

  it("groups all impacts and the viewer with concepts under the original keys", () => {
    for (const key of ["event_first_impact", "event_second_impact", "concept_third_impact", "audience_you"]) {
      expect(graph.getNodeAttribute(key, "kind")).toBe("concept");
    }
  });

  it.each([
    ["char_shinji", "relationship", "char_asuka", "related_to"],
    ["char_shinji", "member_of_family", "family_ikari", "member_of"],
    ["char_misato", "activity_at", "loc_central_dogma"],
    ["char_ritsuko", "angel_encounter", "angel_11_iruel", "related_to"],
    ["angel_01_adam", "angel_lore", "concept_white_moon", "related_to"],
    ["concept_hedgehogs_dilemma", "concept_link", "concept_trauma", "related_to"],
    ["char_kaworu", "equipment_link", "eva_mass_production", "related_to"],
    ["event_operation_yashima", "event_context", "char_rei", "related_to"],
    ["magi_casper", "governs", "loc_tokyo3"],
    ["org_gehirn", "institutional_link", "org_nerv", "related_to"],
    ["char_misato", "motif", "concept_yebisu", "related_to"],
    ["char_kaworu", "operates", "eva_unit02"],
    ["char_keel", "scenario", "concept_third_impact", "related_to"],
  ])("preserves %s → %s → %s from the mixed connection table", (source, kind, target, expected = kind) => {
    const key = [source, kind, target].join("--");
    expect(graph.extremities(key)).toEqual([source, target]);
    expect(graph.isDirected(key)).toBe(true);
    expect(graph.getEdgeAttribute(key, "kind")).toBe(expected);
  });
});
