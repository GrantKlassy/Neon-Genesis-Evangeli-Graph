import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const relationship = {
  schema: edgeSchema("relationship")
    .describe("An interpersonal bond or action in the author's narrative direction."),
  endpoints: {
    character: ["character"],
  },
} satisfies EdgeDefinition;
