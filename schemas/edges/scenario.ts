import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const scenario = {
  schema: edgeSchema("scenario")
    .describe("A person or institution and a plan, prophecy, objective or means of coordination."),
  endpoints: {
    character: ["concept"],
    organization: ["concept"],
  },
} satisfies EdgeDefinition;
