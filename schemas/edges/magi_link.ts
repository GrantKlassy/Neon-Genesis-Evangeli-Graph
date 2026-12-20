import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const magiLink = {
  schema: edgeSchema("magi_link")
    .describe("A reciprocal connection in the three-part Magi system."),
  endpoints: {
    magi: ["magi"],
  },
  undirected: true,
} satisfies EdgeDefinition;
