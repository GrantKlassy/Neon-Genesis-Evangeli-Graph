import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const operates = {
  schema: edgeSchema("operates")
    .describe("A character directly operates a Magi computer or commandeers an Eva."),
  endpoints: {
    character: ["magi", "eva"],
  },
} satisfies EdgeDefinition;
