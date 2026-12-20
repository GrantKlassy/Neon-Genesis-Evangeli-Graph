import type { CanonGraph, NodeAttributes } from "../graph/types.ts";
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

function identityTerms(identity: NodeAttributes["identity"]): string[] {
  return [identity.shortcode, identity.displayName, ...identity.aliases, identity.evageeksSlug ?? ""];
}

// Favor direct name and alias hits over incidental mentions in prose.
export function search(graph: CanonGraph, query: string, limit: number) {
  const needle = query.trim().toLowerCase();
  if (!needle) throw new Error("Expected a non-blank search query");
  type Match = ReturnType<typeof nodeSummary> | ReturnType<typeof edgeSummary>;
  const matches: { rank: number; item: Match }[] = [];

  function consider(item: Match, labels: string[], notes: string[]) {
    const terms = [item.key, ...labels].map((s) => s.toLowerCase());
    if (terms.includes(needle)) matches.push({ rank: 0, item });
    else if (terms.some((s) => s.includes(needle))) matches.push({ rank: 1, item });
    else if (notes.some((s) => s.toLowerCase().includes(needle))) matches.push({ rank: 2, item });
  }
  graph.forEachNode((key, node) => {
    const labels = [node.displayName, ...identityTerms(node.identity)];
    const notes = [node.notes, node.identity.notes];
    if (node.kind === "character") {
      labels.push(node.role);
      if (node.surname) {
        labels.push(...identityTerms(node.surname));
        notes.push(node.surname.notes);
      }
    }
    if ("name" in node && typeof node.name === "string") {
      labels.push(node.name);
    }
    consider(nodeSummary(graph, key), labels, notes);
  });
  graph.forEachEdge((key, edge) => consider(edgeSummary(graph, key), [edge.kind], [edge.notes]));
  matches.sort((a, b) => a.rank - b.rank || byKey(a.item, b.item));
  return { total: matches.length, matches: matches.slice(0, limit).map(({ item }) => item) };
}
