import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const manifests = {
  schema: edgeSchema("manifests")
    .describe("A phenomenon and an entity that projects it."),
  endpoints: {
    concept: ["angel", "character", "eva"],
  },
} satisfies EdgeDefinition;
