import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const magi = z.strictObject({
  ...nodeFields("magi", "MAGI"),
  name: text,
  personality: z.enum(["Woman", "Scientist", "Mother"]),
}).superRefine(checkSource).describe("One of the three Magi supercomputers, carrying a personality aspect.");
