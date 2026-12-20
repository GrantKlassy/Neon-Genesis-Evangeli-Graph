import { z } from "zod";
import { text } from "./values.ts";

export const finale = z.strictObject({ kind: z.literal("eoe") });
export const episode = z.strictObject({ kind: z.literal("ep"), episode: z.int().min(1).max(26) });
export const reveal = z.discriminatedUnion("kind", [episode, finale]);
export type Reveal = z.infer<typeof reveal>;

export const tag = z.discriminatedUnion("id", [
  z.strictObject({ id: z.literal("child"), revealedAt: reveal.exactOptional() }),
  z.strictObject({ id: z.literal("dies-by-end-of-series"), revealedAt: finale }),
]);

const definition = { displayName: text };
export const tagDefinitions = z.strictObject({
  child: z.strictObject({ id: z.literal("child"), ...definition }),
  "dies-by-end-of-series": z.strictObject({
    id: z.literal("dies-by-end-of-series"),
    ...definition,
    canonicalGate: finale,
  }),
});
