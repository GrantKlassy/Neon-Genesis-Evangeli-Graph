import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { tag } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const character = z.strictObject({
  ...nodeFields("character"),
  role: text,
  tags: z.array(tag).superRefine((tags, context) => {
    const seen = new Set<string>();
    tags.forEach(({ id }, i) => {
      if (seen.has(id)) {
        context.addIssue({ code: "custom", path: [i, "id"], message: "Expected one occurrence of this tag per character" });
      }
      seen.add(id);
    });
  }).exactOptional(),
}).describe("An individual member of the cast, including Pen Pen.");
