import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const event = z.strictObject({
  ...nodeFields("event", "EVENTS"),
  name: text,
}).superRefine(checkSource).describe("A named historical event or operation.");
