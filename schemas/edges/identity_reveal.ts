import { reveal } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";
import { edgeSchema, type EdgeDefinition } from "../shared/edge.ts";

export const identityReveal = {
  schema: edgeSchema("identity_reveal").safeExtend({
    revealedAt: reveal,
    revealedAtSource: text,
  })
    .describe("A revealed identity, origin, host, soul or personality connection."),
  endpoints: {
    angel: ["angel"],
    audience: ["angel"],
    character: ["angel", "character", "eva"],
    eva: ["angel", "character"],
    magi: ["character"],
  },
} satisfies EdgeDefinition;
