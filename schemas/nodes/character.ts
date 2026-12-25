import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { episode, tag } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

const tv = episode.shape.episode;
const milestone = z.strictObject({
  episode: z.union([tv, z.enum(["25′", "26′"])]),
  label: text,
});

function order(event: z.infer<typeof milestone>) {
  return typeof event.episode === "number" ? event.episode : event.episode === "25′" ? 27 : 28;
}

export const character = z.strictObject({
  ...nodeFields("character"),
  role: text,
  appearances: z.array(tv).min(1)
    .refine(items => items.every((n, i) => !i || n > items[i - 1]!), "Expected strictly increasing TV episode numbers")
    .meta({ uniqueItems: true, description: "TV episodes featuring the character, in broadcast order." }),
  milestones: z.array(milestone)
    .refine(items => items.every((event, i) => !i || order(event) >= order(items[i - 1]!)),
      "Expected milestones in TV episode order, then 25′ and 26′"),
  tags: z.array(tag).length(1).exactOptional(),
}).describe("An individual member of the cast, including Pen Pen.");
