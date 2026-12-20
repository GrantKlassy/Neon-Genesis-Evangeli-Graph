import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const location = z.strictObject(nodeFields("location")).describe("A physical place, installation or subspace.");
