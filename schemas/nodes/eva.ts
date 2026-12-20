import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const eva = z.strictObject({
  ...nodeFields("eva"),
  number: z.int().nonnegative().describe("Unit designation. 99 denotes the Mass Production series."),
}).describe("A numbered Evangelion unit or the Mass Production series.");
