import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { formatIssue, serializeGraph, type GraphDocument, type NodeAttributes } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";

// Taken before migration. Only object keys and the top-level edge order are normalized.
const original = "bc95c9d3bcc9a486b758aaf14c15c03602f122726d18967fd5126caa25bc3aa2";
// The v1 digest cannot detect renaming a v2 kind that used to be generic.
const classification = "916509d370e26ff3cf2d4ef268f66c6875e0d84ecc4edb680a902af96c0eb6ee";

const color = z.string().regex(/^#[0-9a-f]{6}$/);
const annotations = z.strictObject({
  paletteByShortcode: z.record(z.string(), z.tuple([color, color, color])),
  weightByKind: z.record(z.string(), z.number().positive()),
});

function digest(value: unknown): string {
  const json = JSON.stringify(value, (_, item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map((key) => [key, Reflect.get(item, key)]));
  });
  return createHash("sha256").update(json).digest("hex");
}

export function recoverV1(document: GraphDocument) {
  const file = new URL("./v1-annotations.json", import.meta.url);
  const { paletteByShortcode, weightByKind } = annotations.parse(JSON.parse(readFileSync(file, "utf8")));
  function restore(identity: NodeAttributes["identity"]) {
    const palette = paletteByShortcode[identity.shortcode];
    assert(palette, `Missing v1 palette for ${identity.shortcode}`);
    delete paletteByShortcode[identity.shortcode];
    const [primary, ...secondary] = palette;
    return { ...identity, primary, secondary };
  }

  const nodes = Object.fromEntries(document.nodes.map(({ key, attributes }) => {
    const surname = attributes.kind === "character" && attributes.surname;
    return [key, {
      ...attributes,
      identity: restore(attributes.identity),
      ...(surname && { surname: restore(surname) }),
    }];
  }));
  assert.deepEqual(Object.keys(paletteByShortcode), [], "Unmatched v1 identities");

  const edges = document.edges.map(({ key, source, target, attributes }) => {
    const kind = Object.hasOwn(weightByKind, attributes.kind) ? attributes.kind : "generic";
    // This one mutual link had the larger endpoint first in the original array.
    const flipped = key === "magi_balthasar--magi_link--magi_melchior";
    const [from, to] = flipped ? [target, source] : [source, target];
    return { from, to, ...attributes, kind, weight: weightByKind[kind] };
  });
  edges.sort((a, b) => {
    for (const field of ["from", "kind", "to"] as const) {
      if (a[field] !== b[field]) return a[field] < b[field] ? -1 : 1;
    }
    return 0;
  });
  return { $schema: "./graph.schema.json", ...document.attributes, schemaVersion: 1, nodes, edges };
}

export function verifyMigration(document: GraphDocument): void {
  assert.equal(digest(recoverV1(document)), original, "Content differs from the complete v1 source");
  const mappings = document.edges.map(({ key, source, target, attributes, undirected }) =>
    [key, source, target, attributes.kind, undirected ?? false]);
  assert.equal(digest(mappings), classification, "Keys, classified relationships or directions differ from the migration");
}

if (import.meta.main) {
  const result = loadGraph();
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  const document = serializeGraph(result.graph);
  verifyMigration(document);
  console.log(`Verified all v1 fields and v2 edge mappings for ${document.nodes.length} nodes and ${document.edges.length} edges.`);
}
