import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const caused = {
  uniqueBy: "orderedPair",
  schema: edgeSchema("caused")
    .describe("A trigger or contributing circumstance leads to an event or effect."),
  endpoints: {
    angel: ["event", "concept"],
    character: ["event", "concept"],
    concept: ["event", "concept"],
    eva: ["event", "concept"],
    event: ["event", "concept"],
    location: ["event", "concept"],
    organization: ["event", "concept"],
  },
} satisfies EdgeDefinition;
