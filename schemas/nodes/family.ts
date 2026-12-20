import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const family = z.strictObject(nodeFields("family")).describe("A lineage shared by at least two cast members.");
