import { z } from "zod";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const evaPeer = {
  schema: edgeSchema("eva_peer").safeExtend({ notes: z.string() })
    .describe("Two individual Eva units belong to the same roster, excluding Mass Production."),
  endpoints: {
    eva: ["eva"],
  },
  undirected: true,
} satisfies EdgeDefinition;
