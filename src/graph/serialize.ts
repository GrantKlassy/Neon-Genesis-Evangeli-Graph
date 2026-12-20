import { serializedGraph } from "../../schemas/graph.ts";
import type { CanonGraph, GraphDocument } from "./types.ts";

export function byKey(a: { key: string }, b: { key: string }): number {
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

export function serializeGraph(graph: CanonGraph): GraphDocument {
  // Graphology owns the interchange format. Recheck its optional fields against
  // the stronger dataset contract before exposing the result to consumers.
  const document = serializedGraph.parse(graph.export());
  document.nodes.sort(byKey);
  document.edges.sort(byKey);
  return document;
}

export function graphJSON(graph: CanonGraph): string {
  return JSON.stringify(serializeGraph(graph), null, 2) + "\n";
}
