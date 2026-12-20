import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const caused = {
  uniqueBy: "orderedPair",
  schema: edgeSchema("caused")
    .describe("A trigger or contributing circumstance leads to an event or effect."),
  endpoints: {
    angel: ["concept"],
    character: ["concept"],
    concept: ["concept"],
    eva: ["concept"],
    location: ["concept"],
    organization: ["concept"],
  },
} satisfies EdgeDefinition;
