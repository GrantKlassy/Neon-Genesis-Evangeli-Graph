import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const angelLore = {
  schema: edgeSchema("angel_lore")
    .describe("An Angel and its origin, substance or associated prophecy, in narrative order."),
  endpoints: {
    angel: ["concept"],
    concept: ["angel"],
  },
} satisfies EdgeDefinition;
