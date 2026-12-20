import { z } from "zod";
import { angel } from "./angel.ts";
import { audience } from "./audience.ts";
import { character } from "./character.ts";
import { concept } from "./concept.ts";
import { eva } from "./eva.ts";
import { event } from "./event.ts";
import { family } from "./family.ts";
import { location } from "./location.ts";
import { magi } from "./magi.ts";
import { organization } from "./organization.ts";

export const nodeSchemas = [
  angel, audience, character, concept, eva, event, family, location, magi, organization,
] as const;

export const nodeAttributes = z.discriminatedUnion("kind", nodeSchemas);
export type NodeKind = z.infer<typeof nodeAttributes>["kind"];
