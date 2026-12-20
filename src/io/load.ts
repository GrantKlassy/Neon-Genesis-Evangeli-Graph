import { readdirSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { z } from "zod";
import { edgeRecord, graphHeader, nodeRecord } from "../../schemas/graph.ts";
import { assemble, type ValidationResult } from "../graph/build.ts";
import { Diagnostics, origin, type Located } from "../graph/diagnostics.ts";
import type { EdgeRecord, NodeRecord } from "../graph/types.ts";
import { readJSON } from "./json.ts";

function discover(root: string, diagnostics: Diagnostics): string[] {
  const files: string[] = [];
  try {
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (entry.isDirectory()) continue;
      const file = join(entry.parentPath, entry.name);
      const path = relative(root, file).split(sep).join("/");
      if (entry.isFile() && path.endsWith(".json")) {
        files.push(path);
      } else {
        diagnostics.error(origin(file, null), "", "Only regular .json files belong in the data tree", path);
      }
    }
  } catch (cause) {
    diagnostics.error(origin(root, null), "", "Expected a readable graph data directory", String(cause));
  }
  return files.sort();
}

const batch = z.array(z.unknown()).min(1, "Expected at least one edge. Remove empty edge files.");

export function loadGraph(root = "data"): ValidationResult {
  const diagnostics = new Diagnostics();
  const files = discover(root, diagnostics);
  const nodes: Located<NodeRecord>[] = [];
  const invalidNodes = new Set<string>();
  const edges: Located<EdgeRecord>[] = [];
  const headerFile = join(root, "graph.json");
  const metadata = files.includes("graph.json") ? readJSON(headerFile, "graph", diagnostics) : undefined;
  const at = origin(headerFile, metadata);
  if (!files.includes("graph.json")) diagnostics.error(at, "", "Expected data/graph.json", undefined);
  const header = metadata === undefined ? undefined : diagnostics.parse(graphHeader, metadata, at);

  for (const path of files) {
    if (path === "graph.json" || path.startsWith("edges/")) continue;
    const file = join(root, path);
    const id = basename(path, ".json");
    const raw = readJSON(file, id, diagnostics);
    const location = origin(file, raw, "$", id);
    if (!path.startsWith("nodes/")) {
      diagnostics.error(location, "", "Expected graph.json, nodes/<kind>/<id>.json or edges/<kind>/<id>.json", path);
      continue;
    }
    const value = raw === undefined ? undefined : diagnostics.parse(nodeRecord, raw, location);
    if (!value) {
      invalidNodes.add(location.entity);
      continue;
    }
    const expected = `nodes/${value.attributes.kind}/${value.key}.json`;
    if (path !== expected) diagnostics.error(location, ".key", `Store this node at ${expected}`, path);
    nodes.push({ value, at: location });
  }
  if (!nodes.length) diagnostics.error(at, ".nodes", "Expected at least one valid node under nodes/", 0);

  const kinds = new Map(nodes.map(({ value }) => [value.key, value.attributes.kind]));
  const storage = new Map<string, string>();
  for (const path of files.filter((p) => p.startsWith("edges/"))) {
    const file = join(root, path);
    const owner = path.split("/")[2]?.replace(/\.json$/, "") ?? "edges";
    const raw = readJSON(file, owner, diagnostics);
    if (raw === undefined) continue;
    const records = diagnostics.parse(batch, raw, origin(file, raw, "$", owner));
    records?.forEach((record, index) => {
      const location = origin(file, record, `$[${index}]`, owner);
      const value = diagnostics.parse(edgeRecord, record, location);
      if (!value) return;
      edges.push({ value, at: location });
      const { source } = value;
      const kind = kinds.get(source);
      if (!kind) return; // The shared preflight will report the missing source.
      const prefix = `edges/${kind}/${source}`;
      const whole = prefix + ".json";
      const part = `${prefix}/${value.attributes.kind}.json`;
      if (path !== whole && path !== part) {
        diagnostics.error(location, ".source", `Store this edge at ${whole} or ${part}`, path);
        return;
      }
      const previous = storage.get(source);
      if (previous && (previous === whole) !== (path === whole)) {
        diagnostics.error(location, ".source", `Choose one storage mode for ${source}, also found ${previous}`, path);
      }
      storage.set(source, path);
    });
  }
  return assemble(header, nodes, edges, diagnostics, invalidNodes);
}
