import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource, finale } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const audience = z.strictObject({
  ...nodeFields("audience", "CONCEPTS"),
  name: text,
  revealedAt: finale,
  revealedAtSource: text,
}).superRefine(checkSource).describe("The viewer as part of Lilim, revealed at the finale.");
