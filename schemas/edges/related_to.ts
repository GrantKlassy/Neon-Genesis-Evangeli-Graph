import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const relatedTo = {
  schema: edgeSchema("related_to").describe("A personal, thematic or operational connection in source order."),
  endpoints: {
    angel: ["concept"],
    character: ["angel", "character", "concept", "eva"],
    concept: ["angel", "character", "concept", "eva", "location"],
    eva: ["concept"],
    location: ["organization"],
    organization: ["character", "concept", "organization"],
  },
} satisfies EdgeDefinition;
