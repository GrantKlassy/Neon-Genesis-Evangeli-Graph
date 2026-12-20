import { z } from "zod";
import { edgeRecord, graphHeader, nodeRecord, serializedGraph } from "./graph.ts";
import { edgeDefinitions, edgeRule, nodeSchemas } from "./registry.ts";

export function listTypes() {
  const nodes = nodeSchemas.map((schema) => ({
    kind: schema.shape.kind.value,
    description: schema.description,
  }));
  const edges = edgeDefinitions.map(({ schema }) => ({
    kind: schema.shape.kind.value,
    description: schema.description,
    ...edgeRule(schema.shape.kind.value),
  }));
  return { nodes, edges };
}

export function schemaFor(kind: string) {
  const options: z.core.ToJSONSchemaParams = {
    reused: kind === "graph" ? "ref" : "inline",
    override({ jsonSchema }) {
      if (jsonSchema.properties?.["revealedAtSource"]) {
        jsonSchema.dependentRequired = {
          revealedAt: ["revealedAtSource"],
          revealedAtSource: ["revealedAt"],
        };
      }
    },
  };
  if (kind === "graph") return z.toJSONSchema(serializedGraph, options);
  if (kind === "header") return z.toJSONSchema(graphHeader, options);
  const node = nodeSchemas.find((schema) => schema.shape.kind.value === kind);
  if (node) return z.toJSONSchema(nodeRecord.extend({ attributes: node }), options);
  const edge = edgeDefinitions.find(({ schema }) => schema.shape.kind.value === kind);
  if (!edge) throw new Error(`Unknown kind "${kind}". Use graph types to list the registry.`);
  const rule = edgeRule(edge.schema.shape.kind.value);
  const undirected = rule.undirected ? z.literal(true) : z.literal(false).exactOptional();
  return {
    ...z.toJSONSchema(edgeRecord.extend({ attributes: edge.schema, undirected }), options),
    "x-endpoints": rule.endpoints,
    "x-allowSelfLoops": rule.allowSelfLoops,
    "x-uniqueBy": rule.uniqueBy,
  };
}
