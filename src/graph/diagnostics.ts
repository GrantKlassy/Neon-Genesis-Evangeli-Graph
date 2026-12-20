import type { z } from "zod";

export type Origin = { file: string; entity: string; path: string };
export type Located<T> = { value: T; at: Origin };
export type Diagnostic = Origin & {
  severity: "error" | "warning";
  expected: string;
  actual: unknown;
};

export function origin(file: string, value: unknown, path = "$", fallback = "graph"): Origin {
  const key = value && typeof value === "object" && "key" in value ? value.key : undefined;
  return { file, path, entity: typeof key === "string" && key ? key : fallback };
}

function propertyPath(parts: PropertyKey[]): string {
  return parts.map((p) => typeof p === "number" ? `[${p}]` : `.${String(p)}`).join("");
}

function readPath(value: unknown, parts: PropertyKey[]): unknown {
  for (const part of parts) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, part)) return undefined;
    value = Reflect.get(value, part);
  }
  return value;
}

export class Diagnostics {
  readonly errors: Diagnostic[] = [];
  readonly warnings: Diagnostic[] = [];

  error(at: Origin, field: string, expected: string, actual: unknown): void {
    this.errors.push({
      ...at, path: at.path + field, severity: "error", expected,
      actual: actual === undefined ? "<missing>" : actual,
    });
  }

  warn(at: Origin, field: string, expected: string, actual: unknown): void {
    this.warnings.push({ ...at, path: at.path + field, severity: "warning", expected, actual });
  }

  parse<T>(schema: z.ZodType<T>, value: unknown, at: Origin): T | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;

    for (const issue of result.error.issues) {
      const [section, index] = issue.path;
      let location = at;
      if ((section === "nodes" || section === "edges") && typeof index === "number") {
        location = origin(at.file, readPath(value, [section, index]), at.path, `${section}[${index}]`);
      }
      if (issue.code === "unrecognized_keys") {
        for (const key of issue.keys) {
          const path = [...issue.path, key];
          this.error(location, propertyPath(path), "Remove this unknown property", readPath(value, path));
        }
      } else {
        const expected = issue.message === "Invalid input" && issue.path.includes("extensions")
          ? "Expected a JSON value with finite numbers"
          : issue.message;
        this.error(location, propertyPath(issue.path), expected, readPath(value, issue.path));
      }
    }
    return undefined;
  }
}

export function formatIssue(issue: Diagnostic): string {
  const { severity, file, entity, path, expected, actual } = issue;
  let value: string;
  try {
    value = JSON.stringify(actual) ?? String(actual);
  } catch {
    value = String(actual);
  }
  const preview = value.length > 240 ? value.slice(0, 237) + "..." : value;
  return `${severity.toUpperCase()} ${file} ${path} [${entity}] ${expected} (actual ${preview})`;
}
