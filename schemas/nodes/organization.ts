import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const organization = z.strictObject({
  ...nodeFields("organization", "ORGANIZATIONS"),
  name: text,
}).superRefine(checkSource).describe("A government, agency, committee or other organized body.");
