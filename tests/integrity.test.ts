import { MultiGraph } from "graphology";
import { describe, expect, it, vi } from "vitest";
import { buildGraph, validateGraph } from "../src/graph/index.ts";
import { full, sample } from "./fixtures.ts";

describe("preflight", () => {
  it("reports both dangling endpoints before Graphology can import any records", () => {
    const input = sample();
    const edge = input.edges[0]!;
    edge.source = "char_missing";
    edge.target = "eva_missing";
    const spy = vi.spyOn(MultiGraph.prototype, "import");
    try {
      const result = validateGraph(input);
      expect(spy).not.toHaveBeenCalled();
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual([
        expect.objectContaining({ entity: edge.key, path: "$.edges[0].source", actual: "char_missing" }),
        expect.objectContaining({ entity: edge.key, path: "$.edges[0].target", actual: "eva_missing" }),
      ]);
    } finally {
      spy.mockRestore();
    }
  });

  it("rejects duplicate IDs within and across entity namespaces", () => {
    const input = sample();
    input.nodes.push(input.nodes[0]!);
    input.edges.push(input.edges[0]!, { ...input.edges[0]!, key: input.nodes[0]!.key });
    const { errors } = validateGraph(input);
    expect(errors.filter((e) => e.expected.includes("unique ID"))).toHaveLength(3);
  });

  it("rejects duplicates even when an author changes a key or endpoint order", () => {
    const input = full();
    const original = input.edges.find((edge) => edge.attributes.kind === "related_to")!;
    input.edges.push({
      key: "parallel_relationship", source: original.target, target: original.source,
      attributes: { kind: "related_to" },
    });
    expect(() => buildGraph(input)).toThrow("Duplicate relationship");
  });

  it("checks the ordered pair of endpoint types and the direction flag", () => {
    const input = sample();
    const edge = input.edges[0]!;
    [edge.source, edge.target] = [edge.target, edge.source];
    edge.undirected = true;
    const { errors } = validateGraph(input);
    expect(errors.map((e) => e.path)).toEqual([
      "$.edges[0].undirected", "$.edges[0].source",
    ]);
    const other = full();
    other.edges.push({
      key: "bad_target", source: "char_shinji", target: "char_kaji", attributes: { kind: "pilots" },
    });
    expect(() => buildGraph(other)).toThrow("requires target kind eva");
  });

  it("rejects a self-reference even if the endpoint kinds match", () => {
    const input = sample();
    input.edges.push({
      key: "test_loop", source: "char_shinji", target: "char_shinji", attributes: { kind: "related_to" },
    });
    expect(() => buildGraph(input)).toThrow("requires two distinct nodes");
  });

  it("requires the native undirected flag and the lexicographically smaller owner", () => {
    const input = full();
    const pair = input.edges.find((e) => e.attributes.kind === "peer")!;
    delete pair.undirected;
    expect(() => buildGraph(input)).toThrow("Expected true for peer");
    pair.undirected = true;
    [pair.source, pair.target] = [pair.target, pair.source];
    expect(() => buildGraph(input)).toThrow("smaller ID");
  });

  it("allows implicit inherited gates but rejects an explicitly earlier gate", () => {
    const input = sample();
    const source = input.nodes[0]!.attributes;
    source.revealedAt = { kind: "eoe" };
    expect(validateGraph(input).ok).toBe(true);
    const edge = input.edges[0]!.attributes;
    edge.revealedAt = { kind: "ep", episode: 5 };
    expect(() => buildGraph(input)).toThrow("at least as late");
  });
});

describe("domain integrity", () => {
  it("detects alias collisions across nodes and duplicate spellings within a node", () => {
    const input = full();
    const node = input.nodes.find((n) => n.key === "char_asuka")!;
    if (node.attributes.kind !== "character") throw new Error("Expected a character");
    node.attributes.aliases!.push("SHINJI");
    expect(() => buildGraph(input)).toThrow("already claimed");
    node.attributes.aliases = ["Asuka-Langley Soryu"];
    expect(() => buildGraph(input)).toThrow("already claimed");
  });

  it("checks unique Eva designations and display names", () => {
    const input = full();
    const eva = input.nodes.find((n) => n.key === "eva_unit02")!.attributes;
    if (eva.kind !== "eva") throw new Error("Expected an Eva");
    eva.number = 1;
    expect(() => buildGraph(input)).toThrow("eva 1");
    const another = sample();
    another.nodes[1]!.attributes.displayName = "shinji";
    expect(() => buildGraph(another)).toThrow("attributes.displayName");
  });

  it("rejects a cross-kind peer and an Eva membership in a family", () => {
    const input = full();
    input.edges.push({
      key: "bad_peer", source: "eva_unit01", target: "magi_casper", undirected: true, attributes: { kind: "peer" },
    }, {
      key: "bad_membership", source: "eva_unit01", target: "family_ikari", attributes: { kind: "member_of" },
    });
    expect(validateGraph(input).errors.map((error) => error.entity)).toEqual(["bad_peer", "bad_membership"]);
  });

  it("keeps the viewer finale-gated with an identity reveal", () => {
    const input = full();
    const viewer = input.nodes.find((n) => n.key === "audience_you")!;
    delete viewer.attributes.revealedAt;
    expect(() => buildGraph(input)).toThrow("finale gate");
    viewer.attributes.revealedAt = { kind: "eoe" };
    input.edges = input.edges.filter((e) => e.source !== viewer.key);
    expect(() => buildGraph(input)).toThrow("18th Angel");
  });

  it("rejects missing or invalid Angel successors", () => {
    const input = full();
    const edge = input.edges.find((e) => e.source === "angel_02_lilith" && e.attributes.kind === "angel_sequence")!;
    edge.target = "angel_01_adam";
    expect(() => buildGraph(input)).toThrow("next Angel");
    input.edges = input.edges.filter((e) => e !== edge);
    expect(() => buildGraph(input)).toThrow("outgoing angel_sequence");
  });

  it("rejects a broken family or Magi triangle without imposing a global edge count", () => {
    const input = full();
    input.edges = input.edges.filter((e) =>
      !(e.attributes.kind === "member_of" && e.source === "char_naoko") &&
      !(e.attributes.kind === "peer" && e.source === "magi_casper"));
    const result = validateGraph(input);
    expect(result.errors.some((e) => e.entity === "family_akagi")).toBe(true);
    expect(result.errors.some((e) => e.entity === "magi_casper")).toBe(true);
  });

  it("requires a pilot assignment for a Child and respects Kaworu's documented exception", () => {
    const input = sample();
    input.edges = [];
    expect(() => buildGraph(input)).toThrow("designated Child");
    const other = full();
    other.edges.push({
      key: "test_assignment", source: "char_kaworu", target: "eva_unit02", attributes: { kind: "pilots" },
    });
    expect(() => buildGraph(other)).toThrow("commandeers");
  });

  it("distinguishes cyclic containment from legitimate cycles elsewhere in the graph", () => {
    const input = full();
    input.edges.push({
      key: "test_contains", source: "loc_tokyo3", target: "loc_nerv_hq",
      attributes: { kind: "located_in" },
    });
    expect(() => buildGraph(input)).toThrow("cycle");
    input.edges.pop();
    const graph = buildGraph(input);
    expect(graph.hasDirectedEdge("angel_12_leliel", "eva_unit01")).toBe(true);
    expect(graph.hasDirectedEdge("eva_unit01", "angel_12_leliel")).toBe(true);
  });

  it("keeps warnings distinct from errors for isolated entities", () => {
    const input = sample();
    input.nodes.shift();
    input.edges = [];
    const result = validateGraph(input);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([expect.objectContaining({ severity: "warning", entity: "eva_unit01" })]);
  });
});
