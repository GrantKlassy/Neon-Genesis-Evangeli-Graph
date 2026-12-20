import { z } from "zod";
import { sourceFields } from "./reveal.ts";
import { extensions, shortcode, text } from "./values.ts";

export function identity<const T extends string>(group: T) {
  return z.strictObject({
    shortcode,
    kind: z.literal(group),
    displayName: text,
    aliases: z.array(text).min(1).superRefine((aliases, context) => {
      aliases.forEach((alias, i) => {
        if (aliases.indexOf(alias) !== i) {
          context.addIssue({ code: "custom", path: [i], message: "Expected a unique spelling within this identity" });
        }
      });
    }).meta({ uniqueItems: true }),
    notes: text,
    evageeksSlug: z.string().regex(/^(?!\/|\.\.?(?:\/|$))[^\s:]+$/, "Expected an EvaGeeks article path without scheme, leading slash or spaces").exactOptional(),
  });
}

export function nodeFields<const K extends string, const G extends string>(kind: K, group: G) {
  return {
    kind: z.literal(kind),
    displayName: text,
    notes: text,
    identity: identity(group),
    ...sourceFields,
    extensions,
  };
}
