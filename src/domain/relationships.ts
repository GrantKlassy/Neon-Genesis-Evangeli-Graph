import { edgeRule } from "../../schemas/registry.ts";
import type { Reveal } from "../../schemas/shared/reveal.ts";
import type { Diagnostics, Located, Origin } from "../graph/diagnostics.ts";
import type { EdgeRecord, NodeAttributes } from "../graph/types.ts";

function rank(gate?: Reveal): number {
  if (!gate) return 0;
  return gate.kind === "eoe" ? 27 : gate.episode;
}

export function checkRelationship(
  edge: EdgeRecord,
  from: NodeAttributes,
  to: NodeAttributes,
  at: Origin,
  diagnostics: Diagnostics,
): void {
  const { kind, shortcodes, revealedAt } = edge.attributes;
  const codes = [from.identity.shortcode, to.identity.shortcode];
  if (shortcodes && shortcodes.some((code, i) => code !== codes[i])) {
    diagnostics.error(at, ".attributes.shortcodes", `Expected source then target identity codes ${JSON.stringify(codes)}`, shortcodes);
  }
  // An omitted gate inherits both endpoints. Only explicit gates can contradict them.
  const latest = rank(from.revealedAt) > rank(to.revealedAt) ? from.revealedAt : to.revealedAt;
  if (revealedAt && rank(revealedAt) < rank(latest)) {
    diagnostics.error(at, ".attributes.revealedAt", `Expected a gate at least as late as ${JSON.stringify(latest)} or inherited endpoint gates`, revealedAt);
  }
  if (kind === "angel_sequence" && from.kind === "angel" && to.kind === "angel" && to.number !== from.number + 1) {
    diagnostics.error(at, ".target", `Expected the next Angel, number ${from.number + 1}`, { target: edge.target, number: to.number });
  }
  if (kind === "eva_peer" && from.kind === "eva" && to.kind === "eva" && (from.number === 99 || to.number === 99)) {
    diagnostics.error(at, from.number === 99 ? ".source" : ".target", "Expected an individual unit in the Eva roster", 99);
  }
  if (kind === "pilots" && edge.source === "char_kaworu") {
    diagnostics.error(at, ".source", "Kaworu commandeers an Eva via operates and has no assigned unit", edge.source);
  }
}

export function checkDuplicates(edges: Located<EdgeRecord>[], diagnostics: Diagnostics): void {
  const facts = new Map<string, Map<number, Origin>>();
  for (const { value: { source, target, attributes }, at } of edges) {
    const { uniqueBy } = edgeRule(attributes.kind);
    const pair = uniqueBy === "orderedPair" || source < target ? [source, target] : [target, source];
    const key = [attributes.kind, ...pair].join(":");
    const seen = facts.get(key) ?? new Map<number, Origin>();
    const incident = uniqueBy === "incident" && "incident" in attributes ? rank(attributes.incident) : 0;
    // An unqualified fact (rank 0) overlaps every incident for this pair.
    const first = incident ? seen.get(incident) ?? seen.get(0) : seen.values().next().value;
    if (first) {
      const hint = uniqueBy === "incident" ? " Supply distinct incidents on all occurrences." : "";
      diagnostics.error(at, ".attributes.kind", `Duplicate relationship with ${first.entity} in ${first.file}.${hint}`, key);
    }
    seen.set(incident, at);
    facts.set(key, seen);
  }
}
