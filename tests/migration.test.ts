import { describe, expect, it } from "vitest";
import { dataset } from "./fixtures.ts";

// These examples protect the interpretation of the source without freezing the
// live dataset. The release-specific, all-fields audit is npm run verify:migration.
const graph = dataset();

describe("migrated v1 information", () => {
  it("preserves the source scope, identity vocabulary and per-instance spoiler gates", () => {
    expect(graph.getAttributes()).toMatchObject({
      id: "evangelion",
      source: "Neon Genesis Evangelion (TV, 1995) + End of Evangelion",
      tagDefinitions: { "dies-by-end-of-series": { canonicalGate: { kind: "eoe" } } },
    });
    expect(graph.getNodeAttributes("char_toji")).toMatchObject({
      identity: { shortcode: "toji", aliases: expect.arrayContaining(["Fourth Child"]), evageeksSlug: "Toji_Suzuhara" },
      revealedAt: { kind: "ep", episode: 3 },
      tags: expect.arrayContaining([{ id: "child", revealedAt: { kind: "ep", episode: 17 } }]),
    });
    expect(graph.getNodeAttributes("char_asuka")).toMatchObject({
      surname: { shortcode: "langley", aliases: ["Langley", "Soryu"] },
    });
  });

  it("retains complementary and conflicting notes, citations, identity codes and original directions", () => {
    const lance = graph.getNodeAttributes("concept_lance_of_longinus");
    expect(lance.notes).toContain("Rei (Unit-00)");
    expect(lance.identity.notes).toContain("Asuka");
    expect(graph.getEdgeAttributes("eva_unit00--eliminated--angel_15_arael")).toMatchObject({
      shortcodes: ["unit00", "arael"], revealedAt: { kind: "ep", episode: 22 },
      revealedAtSource: expect.stringContaining("https://wiki.evageeks.org/"),
    });
    expect(graph.hasDirectedEdge("angel_16_armisael", "eva_unit00")).toBe(true);
    expect(graph.hasDirectedEdge("eva_unit00", "angel_16_armisael")).toBe(true);
  });

  it("preserves the structural subgraphs, including the reoriented Magi pair and blank Eva notes", () => {
    expect(graph.getEdgeAttribute("magi_balthasar--magi_link--magi_melchior", "notes")).toBe("Melchior <-> Balthasar (3-in-1)");
    const angels = graph.filterNodes((_, node) => node.kind === "angel");
    expect(angels).toHaveLength(18);
    for (let i = 0; i <= 4; i++) {
      for (let j = i + 1; j <= 4; j++) {
        const key = `eva_unit0${i}--eva_peer--eva_unit0${j}`;
        expect(graph.isUndirected(key)).toBe(true);
        expect(graph.getEdgeAttribute(key, "notes")).toBe("");
      }
    }
    expect(graph.someUndirectedEdge("eva_mass_production", (_, edge) => edge.kind === "eva_peer")).toBe(false);
  });

  it("keeps joint victories and overlapping allegiances as separate facts", () => {
    const team = graph.filterInEdges("angel_10_sahaquiel", (_, edge) => edge.kind === "eliminated");
    expect(team.map((key) => graph.source(key)).sort()).toEqual(["eva_unit00", "eva_unit01", "eva_unit02"]);
    const roles = graph.filterOutEdges("char_kaji", (_, edge) => edge.kind === "member_of_org");
    expect(roles.map((key) => graph.target(key)).sort()).toEqual(["org_japan_gov", "org_nerv", "org_seele"]);
  });

  it.each([
    ["char_misato", "activity_at", "loc_central_dogma"],
    ["char_ritsuko", "angel_encounter", "angel_11_iruel"],
    ["angel_01_adam", "angel_lore", "concept_white_moon"],
    ["concept_hedgehogs_dilemma", "concept_link", "concept_trauma"],
    ["char_kaworu", "equipment_link", "eva_mass_production"],
    ["event_operation_yashima", "event_context", "char_rei"],
    ["magi_casper", "governs", "loc_tokyo3"],
    ["org_gehirn", "institutional_link", "org_nerv"],
    ["char_misato", "motif", "concept_yebisu"],
    ["char_kaworu", "operates", "eva_unit02"],
    ["char_keel", "scenario", "concept_third_impact"],
  ])("preserves %s → %s → %s from the mixed connection table", (source, kind, target) => {
    const key = [source, kind, target].join("--");
    expect(graph.extremities(key)).toEqual([source, target]);
    expect(graph.isDirected(key)).toBe(true);
    expect(graph.getEdgeAttribute(key, "kind")).toBe(kind);
  });
});
