import { z } from "zod";
import { edgeAttributes, nodeAttributes } from "./registry.ts";
import { tagDefinitions } from "./shared/reveal.ts";
import { edgeKey, extensions, nodeKey, text } from "./shared/values.ts";

export const schemaVersion = 2;

export const graphHeader = z.strictObject({
  options: z.strictObject({
    type: z.literal("mixed"),
    multi: z.literal(true),
    allowSelfLoops: z.literal(true),
  }),
  attributes: z.strictObject({
    schemaVersion: z.literal(schemaVersion),
    id: text,
    title: text,
    source: text,
    tagDefinitions,
    extensions,
  }),
});

export const nodeRecord = z.strictObject({ key: nodeKey, attributes: nodeAttributes });
export const edgeRecord = z.strictObject({
  key: edgeKey,
  source: nodeKey,
  target: nodeKey,
  undirected: z.boolean().exactOptional(),
  attributes: edgeAttributes,
});

export const serializedGraph = graphHeader.extend({
  nodes: z.array(nodeRecord).min(1),
  edges: z.array(edgeRecord),
});
