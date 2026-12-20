import { readFileSync } from "node:fs";
import { visit } from "jsonc-parser";
import { origin, type Diagnostics } from "../graph/diagnostics.ts";

export function readJSON(file: string, fallback: string, diagnostics: Diagnostics): unknown {
  let text = "";
  let value: unknown;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file));
    value = JSON.parse(text);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    diagnostics.error(origin(file, null, "$", fallback), "", "Expected a readable UTF-8 JSON document", message);
    return undefined;
  }

  // JSON.parse keeps only the last occurrence of a name. Inspect the original
  // tokens as well, so a duplicate key cannot silently change a record.
  const objects: Set<string>[] = [];
  visit(text, {
    onObjectBegin() { objects.push(new Set()); },
    onObjectEnd() { objects.pop(); },
    onObjectProperty(name, _offset, _length, line, column, getPath) {
      const fields = objects[objects.length - 1]!;
      if (fields.has(name)) {
        const parts = getPath();
        const [i] = parts;
        const entity = Array.isArray(value) && typeof i === "number" ? value[i] : value;
        const path = "$" + [...parts, name].map((part) => typeof part === "number" ? `[${part}]` : `.${part}`).join("");
        diagnostics.error(origin(file, entity, path, fallback), "", `Expected a unique property at line ${line + 1}, column ${column + 1}`, name);
      }
      fields.add(name);
    },
  });
  return value;
}
