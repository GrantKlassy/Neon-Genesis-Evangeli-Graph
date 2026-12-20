import { reveal } from "../shared/reveal.ts";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const attacked = {
  schema: edgeSchema("attacked").safeExtend({
    incident: reveal.describe("When the attack took place. Required to distinguish repeated attacks on one target.").exactOptional(),
  })
    .describe("An Angel assaults a site, unit or character."),
  endpoints: {
    angel: ["location", "eva", "character"],
  },
  uniqueBy: "incident",
} satisfies EdgeDefinition;
