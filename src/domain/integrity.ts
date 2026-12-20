import { DirectedGraph } from "graphology";
import { willCreateCycle } from "graphology-dag";
import type { Diagnostics, Origin } from "../graph/diagnostics.ts";
import type { CanonGraph } from "../graph/types.ts";
import { normalizeName } from "./names.ts";

export function checkIntegrity(
  graph: CanonGraph,
  origins: Map<string, Origin>,
  diagnostics: Diagnostics,
): void {
  const terms = new Map<string, Origin>();
  const designations = new Map<string, Origin>();
  const containment = new DirectedGraph();

  function claim(index: Map<string, Origin>, term: string, at: Origin, field: string): void {
    const normalized = normalizeName(term);
    const previous = index.get(normalized);
    if (previous) {
      diagnostics.error(at, field, `Expected a unique value, already claimed by ${previous.entity} in ${previous.file} ${previous.path}`, term);
    } else {
      index.set(normalized, at);
    }
  }

  graph.forEachNode((key, node) => {
    const at = origins.get(key)!;
    claim(terms, node.displayName, at, ".attributes.displayName");
    node.aliases?.forEach((alias, i) => claim(terms, alias, at, `.attributes.aliases[${i}]`));
    if (graph.degree(key) === 0) {
      diagnostics.warn(at, ".key", "Review this isolated node for missing relationships", key);
    }

    switch (node.kind) {
      case "character": {
        const child = node.tags?.findIndex((tag) => tag.id === "child") ?? -1;
        if (child >= 0 && key !== "char_kaworu" && !graph.someOutEdge(key, (_, edge) => edge.kind === "pilots")) {
          diagnostics.error(at, `.attributes.tags[${child}]`, "Expected a pilots edge for this designated Child", 0);
        }
        break;
      }
      case "angel":
      case "eva":
        claim(designations, `${node.kind} ${node.number}`, at, ".attributes.number");
        break;
      case "concept":
        if (key !== "audience_you") break;
        if (node.revealedAt?.kind !== "eoe") {
          diagnostics.error(at, ".attributes.revealedAt", "Expected a finale gate for the viewer", node.revealedAt);
        }
        if (!graph.someOutEdge(key, (_, edge, _s, _t, _from, to) =>
          edge.kind === "identity_reveal" && to.kind === "angel" && to.number === 18)) {
          diagnostics.error(at, ".attributes.kind", "Expected an identity_reveal to the 18th Angel", key);
        }
        break;
      case "family": {
        const count = graph.filterInEdges(key, (_, edge) => edge.kind === "member_of").length;
        if (count < 2) diagnostics.error(at, ".attributes.kind", "Expected at least two distinct member_of edges", count);
        break;
      }
      case "magi": {
        claim(designations, node.personality, at, ".attributes.personality");
        const count = graph.filterUndirectedEdges(key, (_, edge) => edge.kind === "peer").length;
        if (count !== 2) diagnostics.error(at, ".attributes.kind", "Expected two peers in the triad", count);
        break;
      }
      case "location":
        containment.addNode(key);
        break;
    }
  });

  const angels = graph.filterNodes((_, node) => node.kind === "angel");
  for (const key of angels) {
    const node = graph.getNodeAttributes(key);
    if (node.kind !== "angel") continue;
    const at = origins.get(key)!;
    if (node.number > angels.length) {
      diagnostics.error(at, ".attributes.number", `Expected contiguous Angel numbers 1 through ${angels.length}`, node.number);
    }
    const successors = graph.filterOutEdges(key, (_, edge) => edge.kind === "angel_sequence");
    const expected = node.number < angels.length ? 1 : 0;
    if (successors.length !== expected) {
      diagnostics.error(at, ".attributes.number", `Expected ${expected} outgoing angel_sequence edges at number ${node.number}`, successors);
    }
  }

  // Only nested locations form a DAG. Reciprocal narrative ties and cycles
  // across different kinds are legitimate in the full mixed graph.
  graph.forEachDirectedEdge((key, edge, source, target, from) => {
    if (edge.kind !== "located_in" || from.kind !== "location") return;
    if (willCreateCycle(containment, source, target)) {
      diagnostics.error(origins.get(key)!, ".target", `Expected containment without a cycle back to ${source}`, target);
    } else {
      containment.addDirectedEdgeWithKey(key, source, target);
    }
  });
}
