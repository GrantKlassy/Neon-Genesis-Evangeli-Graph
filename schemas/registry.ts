import { z } from "zod";
import type { EdgeRule } from "./shared/edge.ts";
import { activityAt } from "./edges/activity_at.ts";
import { afflicts } from "./edges/afflicts.ts";
import { angelEncounter } from "./edges/angel_encounter.ts";
import { angelLore } from "./edges/angel_lore.ts";
import { angelSequence } from "./edges/angel_sequence.ts";
import { attacked } from "./edges/attacked.ts";
import { caused } from "./edges/caused.ts";
import { conceptLink } from "./edges/concept_link.ts";
import { eliminated } from "./edges/eliminated.ts";
import { equipmentLink } from "./edges/equipment_link.ts";
import { evaPeer } from "./edges/eva_peer.ts";
import { eventContext } from "./edges/event_context.ts";
import { governs } from "./edges/governs.ts";
import { identityReveal } from "./edges/identity_reveal.ts";
import { institutionalLink } from "./edges/institutional_link.ts";
import { locatedIn } from "./edges/located_in.ts";
import { magiLink } from "./edges/magi_link.ts";
import { manifests } from "./edges/manifests.ts";
import { memberOfFamily } from "./edges/member_of_family.ts";
import { memberOfOrg } from "./edges/member_of_org.ts";
import { motif } from "./edges/motif.ts";
import { operates } from "./edges/operates.ts";
import { pilots } from "./edges/pilots.ts";
import { relationship } from "./edges/relationship.ts";
import { scenario } from "./edges/scenario.ts";

export { nodeSchemas, nodeAttributes, type NodeKind } from "./nodes/index.ts";

export const edgeDefinitions = [
  activityAt,
  afflicts,
  angelEncounter,
  angelLore,
  angelSequence,
  attacked,
  caused,
  conceptLink,
  eliminated,
  equipmentLink,
  evaPeer,
  eventContext,
  governs,
  identityReveal,
  institutionalLink,
  locatedIn,
  magiLink,
  manifests,
  memberOfFamily,
  memberOfOrg,
  motif,
  operates,
  pilots,
  relationship,
  scenario,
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
