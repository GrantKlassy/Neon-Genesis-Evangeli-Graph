import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const angelSequence = {
  schema: edgeSchema("angel_sequence")
    .describe("An Angel immediately precedes the next numbered Angel."),
  endpoints: {
    angel: ["angel"],
  },
} satisfies EdgeDefinition;
