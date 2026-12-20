import { z } from "zod";
import { nodeFields } from "../shared/node.ts";

export const organization = z.strictObject(nodeFields("organization")).describe("A government, agency, committee or other organized body.");
