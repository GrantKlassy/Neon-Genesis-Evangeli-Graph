import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const governs = {
  schema: edgeSchema("governs")
    .describe("A Magi computer takes part in governing an institution or city."),
  endpoints: {
    magi: ["location", "organization"],
  },
} satisfies EdgeDefinition;
