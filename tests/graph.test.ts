import { MultiGraph } from "graphology";
import { describe, expect, expectTypeOf, it } from "vitest";
import { buildGraph, graphJSON, serializeGraph, validateGraph, type EdgeAttributes, type NodeAttributes } from "../src/graph/index.ts";
import { dataset, full, sample } from "./fixtures.ts";

describe("native Graphology interchange", () => {
  it("constructs a typed mixed multigraph and preserves directed and mutual edges", () => {
    const graph = dataset();
    expect(graph).toBeInstanceOf(MultiGraph);
    expect(graph.type).toBe("mixed");
    expect(graph.multi).toBe(true);
    expect(graph.allowSelfLoops).toBe(true);
    expect(graph.directedSize + graph.undirectedSize).toBe(graph.size);
    expect(graph.hasDirectedEdge("char_shinji", "eva_unit01")).toBe(true);
    expect(graph.hasDirectedEdge("eva_unit01", "char_shinji")).toBe(false);
    expect(graph.hasUndirectedEdge("magi_balthasar", "magi_casper")).toBe(true);
    expect(graph.hasUndirectedEdge("magi_casper", "magi_balthasar")).toBe(true);
    expectTypeOf(graph.getNodeAttributes("char_shinji")).toEqualTypeOf<NodeAttributes>();
    expectTypeOf(graph.getEdgeAttributes("char_shinji--pilots--eva_unit01")).toEqualTypeOf<EdgeAttributes>();
  });

  it("round trips the entire document directly through Graphology", () => {
    const graph = dataset();
    const serialized = serializeGraph(graph);
    expect(serialized).toStrictEqual(graph.export());
    expect(MultiGraph.from(serialized).export()).toStrictEqual(serialized);
    expect(serializeGraph(buildGraph(JSON.parse(graphJSON(graph))))).toStrictEqual(serialized);
  });

  it("preserves recursive metadata on the graph, nodes and edges", () => {
    const input = sample();
    const extensions = { "research.evidence": { source: ["TV", { scene: [0, null, true, { note: "S²" }] }] } };
    input.attributes.extensions = extensions;
    input.nodes[0]!.attributes.extensions = extensions;
    input.edges[0]!.attributes.extensions = extensions;
    const graph = buildGraph(input);
    const roundTrip = serializeGraph(graph);
    expect(roundTrip).toStrictEqual(input);
    extensions["research.evidence"].source[0] = "later edit";
    expect(graph.getAttributes().extensions).toEqual(roundTrip.attributes.extensions);
    expect(graph.getAttributes().extensions).not.toEqual(extensions);
  });

  it("sorts by key independently of input and insertion order", () => {
    const original = full();
    const bytes = graphJSON(buildGraph(original));
    original.nodes.reverse();
    original.edges.reverse();
    expect(graphJSON(buildGraph(original))).toBe(bytes);
    const imported = buildGraph(original);
    const reversed = new MultiGraph<NodeAttributes, EdgeAttributes, typeof original.attributes>(original.options);
    reversed.import(original);
    expect(graphJSON(reversed)).toBe(graphJSON(imported));
    expect(bytes.endsWith("\n")).toBe(true);
  });

  it("keeps distinct parallel facts and does not derive IDs from labels", () => {
    const input = sample();
    input.nodes[0]!.attributes.displayName = "Changed";
    input.edges.push({
      key: "test_operation", source: "char_shinji", target: "eva_unit01",
      attributes: { kind: "operates", notes: "Separate action for the test." },
    });
    const graph = buildGraph(input);
    expect(graph.neighbors("char_shinji")).toEqual(["eva_unit01"]);
    expect(graph.outEdges("char_shinji", "eva_unit01").sort()).toEqual(["char_shinji--pilots--eva_unit01", "test_operation"]);
    expect(graph.getNodeAttribute("char_shinji", "displayName")).toBe("Changed");
  });

  it("supports same-kind attacks in distinct incidents while rejecting duplicate or ambiguous incidents", () => {
    const input = full();
    const attack = input.edges.find((edge) => edge.attributes.kind === "attacked")!;
    if (attack.attributes.kind !== "attacked") throw new Error("Expected an attack");
    const repeated = {
      ...attack, key: "test_repeat",
      attributes: { ...attack.attributes, incident: { kind: "ep" as const, episode: 2 } },
    };
    input.edges.push(repeated);
    expect(validateGraph(input).ok).toBe(false);
    attack.attributes.incident = { kind: "ep", episode: 1 };
    const graph = buildGraph(input);
    expect(graph.outEdges(attack.source, attack.target)).toContain("test_repeat");
    repeated.attributes.incident.episode = 1;
    expect(() => buildGraph(input)).toThrow("Duplicate relationship");
  });
});
