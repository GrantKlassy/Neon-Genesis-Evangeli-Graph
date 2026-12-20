import { normalizeName } from "../domain/names.ts";
import type { CanonGraph } from "../graph/types.ts";
import { byKey } from "../graph/serialize.ts";

function counts(kinds: string[]) {
  const result: Record<string, number> = {};
  for (const kind of kinds.sort()) result[kind] = (result[kind] ?? 0) + 1;
  return result;
}

export function stats(graph: CanonGraph) {
  return {
    id: graph.getAttribute("id"),
    schemaVersion: graph.getAttribute("schemaVersion"),
    nodes: graph.order,
    edges: graph.size,
    directed: graph.directedSize,
    undirected: graph.undirectedSize,
    selfLoops: graph.selfLoopCount,
    isolated: graph.filterNodes((key) => graph.degree(key) === 0).length,
    nodesByKind: counts(graph.mapNodes((_, node) => node.kind)),
    edgesByKind: counts(graph.mapEdges((_, edge) => edge.kind)),
  };
}

function nodeSummary(graph: CanonGraph, key: string) {
  const { kind, displayName } = graph.getNodeAttributes(key);
  return { key, kind, displayName };
}

function edgeSummary(graph: CanonGraph, key: string) {
  return {
    key,
    kind: graph.getEdgeAttribute(key, "kind"),
    source: graph.source(key),
    target: graph.target(key),
    undirected: graph.isUndirected(key),
  };
}

export function inspect(graph: CanonGraph, command: string, key: string) {
  if (command === "edge") {
    if (!graph.hasEdge(key)) throw new Error(`Unknown edge "${key}"`);
    return graph.export().edges.find((edge) => edge.key === key);
  }
  if (!graph.hasNode(key)) throw new Error(`Unknown node "${key}"`);
  switch (command) {
    case "node":
      return graph.export().nodes.find((node) => node.key === key);
    case "neighbors":
      return graph.neighbors(key).sort().map((neighbor) => nodeSummary(graph, neighbor));
    case "incoming":
    case "outgoing": {
      const keys = command === "incoming" ? graph.inboundEdges(key) : graph.outboundEdges(key);
      return keys.sort().map((edge) => edgeSummary(graph, edge));
    }
    default:
      throw new Error(`Unknown command "${command}"`);
  }
}

export function search(graph: CanonGraph, query: string, limit: number) {
  const needle = normalizeName(query);
  if (!needle) throw new Error("Expected a search query with more than separators");
  type Match = ReturnType<typeof nodeSummary> | ReturnType<typeof edgeSummary>;
  const matches: { rank: number; item: Match }[] = [];

  function consider(item: Match, labels: string[], article?: string) {
    const terms = [item.key, ...labels].map(normalizeName);
    if (terms.includes(needle)) matches.push({ rank: 0, item });
    else if (terms.some((s) => s.includes(needle))) matches.push({ rank: 1, item });
    else if (article) {
      const slug = article.slice(article.lastIndexOf("/") + 1);
      if (normalizeName(article) === needle || normalizeName(slug).includes(needle)) matches.push({ rank: 2, item });
    }
  }
  graph.forEachNode((key, node) => {
    const labels = [node.displayName, node.kind, ...(node.aliases ?? [])];
    if (node.kind === "character") labels.push(node.role);
    consider(nodeSummary(graph, key), labels, node.evageeks);
  });
  graph.forEachEdge((key, edge) => consider(edgeSummary(graph, key), [edge.kind]));
  matches.sort((a, b) => a.rank - b.rank || byKey(a.item, b.item));
  return { total: matches.length, matches: matches.slice(0, limit).map(({ item }) => item) };
}
