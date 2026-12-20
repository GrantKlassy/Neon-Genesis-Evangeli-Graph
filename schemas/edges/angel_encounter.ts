import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const angelEncounter = {
  schema: edgeSchema("angel_encounter")
    .describe("A character encounters, handles, defeats or identifies an Angel."),
  endpoints: {
    character: ["angel"],
  },
} satisfies EdgeDefinition;
