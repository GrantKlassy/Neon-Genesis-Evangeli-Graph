import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const angel = z.strictObject({
  ...nodeFields("angel", "ANGELS"),
  name: text,
  number: z.int().min(1).max(18),
  introducedEpisode: text.describe("Free-form first appearance, including backstory or film"),
}).superRefine(checkSource).describe("A numbered Angel in the TV and film sequence, including humanity.");
