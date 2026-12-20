import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const angel = z.strictObject({
  ...nodeFields("angel"),
  number: z.int().min(1).max(18),
}).describe("A numbered Angel in the TV and film sequence, including humanity.");
