import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const equipmentLink = {
  schema: edgeSchema("equipment_link")
    .describe("Equipment, a control mechanism or a power source and its role or user."),
  endpoints: {
    concept: ["angel", "character", "concept", "eva", "location"],
    eva: ["concept"],
    character: ["eva"],
  },
} satisfies EdgeDefinition;
