import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const location = z.strictObject({
  ...nodeFields("location", "LOCATIONS"),
  name: text,
}).superRefine(checkSource).describe("A physical place, installation or subspace.");
