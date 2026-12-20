import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const memberOf = {
  schema: edgeSchema("member_of").describe("Membership in a family or organization."),
  endpoints: {
    character: ["family", "organization"],
    eva: ["organization"],
  },
} satisfies EdgeDefinition;
