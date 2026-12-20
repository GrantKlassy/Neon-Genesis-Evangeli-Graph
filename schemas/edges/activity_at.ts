import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const activityAt = {
  schema: edgeSchema("activity_at")
    .describe("An action or duty at a site, distinct from physical containment."),
  endpoints: {
    character: ["location"],
    eva: ["location"],
    organization: ["location"],
  },
} satisfies EdgeDefinition;
