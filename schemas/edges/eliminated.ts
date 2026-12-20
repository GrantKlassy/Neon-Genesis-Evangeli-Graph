import { reveal } from "../shared/reveal.ts";
import { evageeks } from "../shared/values.ts";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const eliminated = {
  schema: edgeSchema("eliminated").safeExtend({
    revealedAt: reveal,
    evageeks,
  })
    .describe("An Eva receives credit for defeating an Angel, possibly jointly."),
  endpoints: {
    eva: ["angel"],
  },
} satisfies EdgeDefinition;
