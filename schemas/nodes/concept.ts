import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const concept = z.strictObject(nodeFields("concept")).describe("An event, theme, phenomenon, object or idea.");
