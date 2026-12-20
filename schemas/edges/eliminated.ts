import { reveal } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const eliminated = {
  schema: edgeSchema("eliminated").safeExtend({
    revealedAt: reveal,
    revealedAtSource: text,
  })
    .describe("An Eva receives credit for defeating an Angel, possibly jointly."),
  endpoints: {
    eva: ["angel"],
  },
} satisfies EdgeDefinition;
