import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const memberOfOrg = {
  schema: edgeSchema("member_of_org")
    .describe("A character or Eva belongs to or serves an organization."),
  endpoints: {
    character: ["organization"],
    eva: ["organization"],
  },
} satisfies EdgeDefinition;
