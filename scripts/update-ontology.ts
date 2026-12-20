import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { listTypes } from "../schemas/reference.ts";
import { nodeSchemas } from "../schemas/registry.ts";

const start = "<!-- registry:start -->";
const end = "<!-- registry:end -->";

function pairs(endpoints: Record<string, readonly string[]>, undirected: boolean): string {
  const sources = new Map<string, string[]>();
  for (const [from, targets] of Object.entries(endpoints)) {
    const to = targets.join(", ");
    sources.set(to, [...(sources.get(to) ?? []), from]);
  }
  return [...sources].map(([to, from]) => from.join(", ") + (undirected ? " ↔ " : " → ") + to).join("<br>");
}

export function updateOntology(markdown: string): string {
  const begin = markdown.indexOf(start);
  const finish = markdown.indexOf(end);
  if (begin < 0 || finish <= begin) throw new Error("Missing registry markers in docs/ontology.md");
  const common = new Set(["kind", "displayName", "aliases", "evageeks", "extensions"]);
  const lines = [
    start,
    "### Node kinds",
    "",
    "| Kind | Meaning | Additional fields (optional marked with ?) |",
    "| --- | --- | --- |",
  ];
  for (const schema of nodeSchemas) {
    const required = new Set(z.toJSONSchema(schema).required);
    const fields = Object.keys(schema.shape)
      .filter((name) => !common.has(name))
      .filter((name) => !name.startsWith("revealedAt") || required.has(name))
      .map((name) => name + (required.has(name) ? "" : "?"));
    lines.push(`| \`${schema.shape.kind.value}\` | ${schema.description} | ${fields.join(", ")} |`);
  }

  lines.push("", "### Edge kinds", "", "| Kind | Meaning | Permitted pairs |", "| --- | --- | --- |");
  for (const { kind, description, endpoints, undirected } of listTypes().edges) {
    lines.push(`| \`${kind}\` | ${description} | ${pairs(endpoints, undirected)} |`);
  }
  return markdown.slice(0, begin) + lines.join("\n") + "\n" + markdown.slice(finish);
}

if (import.meta.main) {
  const file = "docs/ontology.md";
  writeFileSync(file, updateOntology(readFileSync(file, "utf8")));
}
