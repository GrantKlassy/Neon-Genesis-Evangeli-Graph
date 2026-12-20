import { z } from "zod";
import { reveal } from "./reveal.ts";
import { evageeks, extensions, text } from "./values.ts";

export function nodeFields<const K extends string>(kind: K) {
  return {
    kind: z.literal(kind),
    displayName: text,
    aliases: z.array(text).min(1)
      .refine((items) => new Set(items).size === items.length, "Expected distinct aliases")
      .meta({ uniqueItems: true }).exactOptional(),
    evageeks,
    revealedAt: reveal.exactOptional(),
    extensions,
  };
}
