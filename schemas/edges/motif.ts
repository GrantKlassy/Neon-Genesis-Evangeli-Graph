import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const motif = {
  schema: edgeSchema("motif")
    .describe("A signature object, habit or recurring state and its associated character or unit."),
  endpoints: {
    character: ["concept"],
    concept: ["character"],
    eva: ["concept"],
  },
} satisfies EdgeDefinition;
