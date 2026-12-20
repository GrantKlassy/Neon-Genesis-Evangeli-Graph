import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const locatedIn = {
  uniqueBy: "orderedPair",
  schema: edgeSchema("located_in")
    .describe("Physical location or containment, from occupant to containing place."),
  endpoints: {
    angel: ["location"],
    concept: ["location"],
    eva: ["location"],
    location: ["location"],
    organization: ["location"],
  },
} satisfies EdgeDefinition;
