import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const eventContext = {
  schema: edgeSchema("event_context")
    .describe("An event and a participant, site, object, survivor or instigator."),
  endpoints: {
    event: ["character", "concept", "eva", "location"],
    character: ["event"],
    organization: ["event"],
  },
} satisfies EdgeDefinition;
