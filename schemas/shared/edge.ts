import { z } from "zod";
import type { NodeKind } from "../nodes/index.ts";
import { checkSource, sourceFields } from "./reveal.ts";
import { extensions, shortcode, text } from "./values.ts";

export type EdgeRule = {
  endpoints: Partial<Record<NodeKind, readonly NodeKind[]>>;
  undirected?: boolean;
  allowSelfLoops?: boolean;
  uniqueBy?: "pair" | "orderedPair" | "incident";
};

export type EdgeDefinition = EdgeRule & { schema: z.ZodObject };

export function edgeSchema<const K extends string>(kind: K) {
  return z.strictObject({
    kind: z.literal(kind),
    notes: text,
    shortcodes: z.tuple([shortcode, shortcode]).exactOptional(),
    ...sourceFields,
    extensions,
  }).superRefine(checkSource);
}
