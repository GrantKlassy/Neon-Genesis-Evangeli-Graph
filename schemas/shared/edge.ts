import { z } from "zod";
import type { NodeKind } from "../nodes/index.ts";
import { reveal } from "./reveal.ts";
import { evageeks, extensions } from "./values.ts";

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
    revealedAt: reveal.exactOptional(),
    evageeks: evageeks.exactOptional(),
    extensions,
  });
}
