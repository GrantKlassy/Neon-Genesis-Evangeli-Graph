import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const pilots = {
  schema: edgeSchema("pilots")
    .describe("A character is an assigned pilot of an Eva."),
  endpoints: {
    character: ["eva"],
  },
} satisfies EdgeDefinition;
