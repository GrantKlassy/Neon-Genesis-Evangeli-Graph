import { z } from "zod";

export const text = z.string().regex(/\S/, "Expected non-blank text");
export const nodeKey = z.string().regex(/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/, "Expected a lower_snake_case node ID with a prefix");
export const edgeKey = z.string().regex(/^[a-z][a-z0-9]*(?:(?:_|-{1,2})[a-z0-9]+)*$/, "Expected a lowercase edge ID with _, - or -- separators");
export const evageeks = z.string().regex(
  /^https:\/\/wiki\.evageeks\.org\/(?!\.{1,2}$)[A-Za-z0-9_().'-]+$/,
  "Expected an HTTPS EvaGeeks article URL",
);

// Namespaces isolate optional research data from the closed domain vocabulary.
const extensionData = z.record(
  z.string().regex(/^[a-z][a-z0-9_-]*(?:\.[a-z][a-z0-9_-]*)*$/),
  z.json(),
);

export const extensions = z.preprocess((input, context) => {
  // Zod records strip __proto__. Reject it before parsing, including nested
  // occurrences. Programmatic callers may also pass cyclic objects.
  const parents = new Set<object>();
  function inspect(value: unknown, path: PropertyKey[]): void {
    if (!value || typeof value !== "object") return;
    if (parents.has(value)) {
      context.addIssue({ code: "custom", path, message: "Expected acyclic JSON metadata" });
      return;
    }
    parents.add(value);
    for (const key of Object.keys(value)) {
      if (key === "__proto__") {
        context.addIssue({ code: "custom", path: [...path, key], message: "Reserved JSON key would be lost during parsing" });
      } else {
        inspect(Reflect.get(value, key), [...path, Array.isArray(value) ? Number(key) : key]);
      }
    }
    parents.delete(value);
  }
  inspect(input, []);
  return input;
}, extensionData).describe("Namespaced JSON metadata. Promote shared facts to typed fields or edges.").exactOptional();
