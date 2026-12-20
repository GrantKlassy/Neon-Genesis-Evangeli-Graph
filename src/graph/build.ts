import { MultiGraph } from "graphology";
import { serializedGraph } from "../../schemas/graph.ts";
import { checkIntegrity } from "../domain/integrity.ts";
import { Diagnostics, formatIssue, origin, type Diagnostic, type Located } from "./diagnostics.ts";
import { byKey } from "./serialize.ts";
import type { CanonGraph, EdgeRecord, GraphHeader, NodeRecord } from "./types.ts";
import { validateRecords } from "./validate.ts";

export type ValidationResult =
  | { ok: true; graph: CanonGraph; errors: []; warnings: Diagnostic[] }
  | { ok: false; errors: Diagnostic[]; warnings: Diagnostic[] };

export function assemble(
  header: GraphHeader | undefined,
  nodes: Located<NodeRecord>[],
  edges: Located<EdgeRecord>[],
  diagnostics: Diagnostics,
  invalidNodes?: ReadonlySet<string>,
): ValidationResult {
  const { errors, warnings } = diagnostics;
  const origins = validateRecords(nodes, edges, diagnostics, invalidNodes);
  if (!header || errors.length) return { ok: false, errors, warnings };

  const graph: CanonGraph = new MultiGraph(header.options);
  graph.import({
    ...header,
    nodes: nodes.map(({ value }) => value).sort(byKey),
    edges: edges.map(({ value }) => value).sort(byKey),
  });
  checkIntegrity(graph, origins, diagnostics);
  if (errors.length) return { ok: false, errors, warnings };
  return { ok: true, graph, errors: [], warnings };
}

// Browser-safe entry for a complete serialized document, including untrusted JSON.
export function validateGraph(input: unknown): ValidationResult {
  const diagnostics = new Diagnostics();
  const file = "<graph>";
  const document = diagnostics.parse(serializedGraph, input, origin(file, input));
  if (!document) return { ok: false, errors: diagnostics.errors, warnings: diagnostics.warnings };
  const { nodes, edges, ...header } = document;
  return assemble(
    header,
    nodes.map((value, i) => ({ value, at: origin(file, value, `$.nodes[${i}]`) })),
    edges.map((value, i) => ({ value, at: origin(file, value, `$.edges[${i}]`) })),
    diagnostics,
  );
}

export function buildGraph(input: unknown): CanonGraph {
  const result = validateGraph(input);
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  return result.graph;
}
