import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const afflicts = {
  schema: edgeSchema("afflicts")
    .describe("A psychological condition or dilemma weighing on a character."),
  endpoints: {
    concept: ["character"],
  },
} satisfies EdgeDefinition;
