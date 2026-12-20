import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const magi = z.strictObject({
  ...nodeFields("magi"),
  personality: z.enum(["Woman", "Scientist", "Mother"]),
}).describe("One of the three Magi supercomputers, carrying a personality aspect.");
