import { z } from "zod";
import { nodeFields } from "../shared/node.ts";
import { checkSource } from "../shared/reveal.ts";
import { text } from "../shared/values.ts";

export const family = z.strictObject({
  ...nodeFields("family", "CHARACTERS"),
  name: text,
}).superRefine(checkSource).describe("A lineage shared by at least two cast members.");
