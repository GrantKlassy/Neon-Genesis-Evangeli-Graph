import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const memberOfFamily = {
  schema: edgeSchema("member_of_family")
    .describe("A character belongs to a family."),
  endpoints: {
    character: ["family"],
  },
} satisfies EdgeDefinition;
