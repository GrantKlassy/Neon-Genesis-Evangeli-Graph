import { z } from "zod";
import { identity, nodeFields } from "../shared/node.ts";
import { checkSource, tag } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const character = z.strictObject({
  ...nodeFields("character", "CHARACTERS"),
  role: text,
  surname: identity("CHARACTERS").exactOptional(),
  tags: z.array(tag).superRefine((tags, context) => {
    const seen = new Set<string>();
    tags.forEach(({ id }, i) => {
      if (seen.has(id)) {
        context.addIssue({ code: "custom", path: [i, "id"], message: "Expected one occurrence of this tag per character" });
      }
      seen.add(id);
    });
  }).exactOptional(),
}).superRefine(checkSource).describe("An individual member of the cast, including Pen Pen.");
