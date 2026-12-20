import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const conceptLink = {
  schema: edgeSchema("concept_link")
    .describe("A thematic or mechanical connection between concepts."),
  endpoints: {
    concept: ["concept"],
  },
} satisfies EdgeDefinition;
