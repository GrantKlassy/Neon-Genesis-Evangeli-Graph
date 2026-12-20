import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const concept = z.strictObject({
  ...nodeFields("concept", "CONCEPTS"),
  name: text,
}).superRefine(checkSource).describe("A theme, phenomenon, artifact or project treated as an idea in the source.");
