import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const institutionalLink = {
  schema: edgeSchema("institutional_link")
    .describe("Institutional control, succession, branch affiliation, selection or intervention."),
  endpoints: {
    organization: ["character", "organization"],
    location: ["organization"],
  },
} satisfies EdgeDefinition;
