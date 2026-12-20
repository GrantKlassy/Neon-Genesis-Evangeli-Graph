import { z } from "zod";
import type { EdgeRule } from "./shared/edge.ts";
import { activityAt } from "./edges/activity_at.ts";
import { afflicts } from "./edges/afflicts.ts";
import { angelSequence } from "./edges/angel_sequence.ts";
import { attacked } from "./edges/attacked.ts";
import { caused } from "./edges/caused.ts";
import { eliminated } from "./edges/eliminated.ts";
import { governs } from "./edges/governs.ts";
import { identityReveal } from "./edges/identity_reveal.ts";
import { locatedIn } from "./edges/located_in.ts";
import { manifests } from "./edges/manifests.ts";
import { memberOf } from "./edges/member_of.ts";
import { operates } from "./edges/operates.ts";
import { peer } from "./edges/peer.ts";
import { pilots } from "./edges/pilots.ts";
import { relatedTo } from "./edges/related_to.ts";

export { nodeSchemas, nodeAttributes, type NodeKind } from "./nodes/index.ts";

export const edgeDefinitions = [
  activityAt,
  afflicts,
  angelSequence,
  attacked,
  caused,
  eliminated,
  governs,
  identityReveal,
  locatedIn,
  manifests,
  memberOf,
  operates,
  peer,
  pilots,
  relatedTo,
] as const;

const [first, ...others] = edgeDefinitions;
export const edgeAttributes = z.discriminatedUnion("kind", [first.schema, ...others.map(({ schema }) => schema)]);
export type EdgeKind = z.infer<typeof edgeAttributes>["kind"];

export function edgeRule(kind: EdgeKind): Required<EdgeRule> {
  const entry: EdgeRule | undefined = edgeDefinitions.find(({ schema }) => schema.shape.kind.value === kind);
  if (!entry) throw new Error(`No edge rule for ${kind}`);
  const { endpoints, undirected = false, allowSelfLoops = false, uniqueBy = "pair" } = entry;
  return { endpoints, undirected, allowSelfLoops, uniqueBy };
}
