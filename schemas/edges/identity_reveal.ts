import { reveal } from "../shared/reveal.ts";
import { evageeks } from "../shared/values.ts";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const identityReveal = {
  schema: edgeSchema("identity_reveal").safeExtend({
    revealedAt: reveal,
    evageeks,
  })
    .describe("A revealed identity, origin, host, soul or personality connection."),
  endpoints: {
    angel: ["angel"],
    concept: ["angel"],
    character: ["angel", "character", "eva"],
    eva: ["angel", "character"],
    magi: ["character"],
  },
} satisfies EdgeDefinition;
