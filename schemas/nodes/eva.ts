import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const eva = z.strictObject({
  ...nodeFields("eva", "EVA"),
  name: text,
  number: z.int().nonnegative().describe("Unit designation. 99 denotes the Mass Production series."),
}).superRefine(checkSource).describe("A numbered Evangelion unit or the Mass Production series.");
