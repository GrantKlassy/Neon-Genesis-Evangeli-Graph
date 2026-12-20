import { edgeRule } from "../../schemas/registry.ts";
import { checkRelationship, checkDuplicates } from "../domain/relationships.ts";
import type { Diagnostics, Located, Origin } from "./diagnostics.ts";
import type { EdgeRecord, NodeRecord } from "./types.ts";

export function validateRecords(
  nodes: Located<NodeRecord>[],
  edges: Located<EdgeRecord>[],
  diagnostics: Diagnostics,
  invalidNodes?: ReadonlySet<string>,
): Map<string, Origin> {
  const origins = new Map<string, Origin>();
  const byId = new Map(nodes.map(({ value }) => [value.key, value.attributes]));

  for (const { value, at } of [...nodes, ...edges]) {
    const previous = origins.get(value.key);
    if (previous) {
      diagnostics.error(at, ".key", `Expected a globally unique ID, already used in ${previous.file} ${previous.path}`, value.key);
    } else {
      origins.set(value.key, at);
    }
  }

  for (const { value: edge, at } of edges) {
    const { source, target, attributes: { kind } } = edge;
    const rule = edgeRule(kind);
    const from = byId.get(source);
    const to = byId.get(target);
    // A malformed node already has a precise diagnostic. Avoid a spurious
    // missing-reference error on every one of its incident edges.
    if (!from && !invalidNodes?.has(source)) diagnostics.error(at, ".source", "Expected an existing source node ID", source);
    if (!to && !invalidNodes?.has(target)) diagnostics.error(at, ".target", "Expected an existing target node ID", target);

    if (source === target && !rule.allowSelfLoops) {
      diagnostics.error(at, ".target", `${kind} requires two distinct nodes`, target);
    }
    if ((edge.undirected ?? false) !== rule.undirected) {
      diagnostics.error(at, ".undirected", `Expected ${rule.undirected} for ${kind}`, edge.undirected);
    }
    if (rule.undirected && source > target) {
      diagnostics.error(at, ".source", `Store the undirected edge under the smaller ID ${target} and swap its endpoints`, source);
    }
    if (!from || !to) continue;

    const targets = rule.endpoints[from.kind];
    if (!targets) {
      diagnostics.error(at, ".source", `${kind} requires source kind ${Object.keys(rule.endpoints).join(" or ")}`, { source, kind: from.kind });
    } else if (!targets.includes(to.kind)) {
      diagnostics.error(at, ".target", `${kind} from ${from.kind} requires target kind ${targets.join(" or ")}`, { target, kind: to.kind });
    }
    checkRelationship(edge, from, to, at, diagnostics);
  }

  checkDuplicates(edges, diagnostics);
  return origins;
}
