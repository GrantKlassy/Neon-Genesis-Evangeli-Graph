import { formatIssue, serializeGraph, type GraphDocument } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";

export function dataset() {
  const result = loadGraph();
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  return result.graph;
}

const source = serializeGraph(dataset());

export function full(): GraphDocument {
  return structuredClone(source);
}

// Independent tests can mutate these copies without touching the source files.
export function sample(): GraphDocument {
  return structuredClone({
    options: source.options,
    attributes: source.attributes,
    nodes: ["char_shinji", "eva_unit01"].map((key) => source.nodes.find((n) => n.key === key)!),
    edges: [source.edges.find((e) => e.key === "char_shinji--pilots--eva_unit01")!],
  });
}
