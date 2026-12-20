import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const peer = {
  schema: edgeSchema("peer").describe("Two individual Eva units or two Magi computers in the same set."),
  endpoints: {
    eva: ["eva"],
    magi: ["magi"],
  },
  undirected: true,
} satisfies EdgeDefinition;
