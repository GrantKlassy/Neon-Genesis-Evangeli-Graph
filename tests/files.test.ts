import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formatIssue, graphJSON, type ValidationResult } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";
import { writeGraph } from "../src/io/write.ts";
import { sample } from "./fixtures.ts";

let root: string;
const pilot = "nodes/character/char_shinji.json";
const whole = "edges/character/char_shinji.json";
const part = "edges/character/char_shinji/pilots.json";

function write(path: string, data: unknown) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
}

function valid(result: ValidationResult) {
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  return result.graph;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "evangeli-data-"));
  const { nodes, edges, ...header } = sample();
  write("graph.json", header);
  for (const { key, attributes } of nodes) write(`nodes/${attributes.kind}/${key}.json`, { key, attributes });
  write(whole, edges);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("canonical file tree", () => {
  it("builds byte-identical files after splitting by kind and changing discovery order", () => {
    const before = valid(loadGraph(root));
    const output = join(root, "dist/graph.json");
    rmSync(join(root, whole));
    write(part, sample().edges);
    const after = valid(loadGraph(root));
    writeGraph(before, output);
    const first = readFileSync(output);
    writeGraph(after, output);
    expect(readFileSync(output)).toEqual(first);
    expect(JSON.parse(first.toString())).toStrictEqual(before.export());
    expect(graphJSON(after)).toEqual(first.toString());
  });

  it("rejects partitioning a source in two ways or by the wrong kind", () => {
    const edge = sample().edges[0]!;
    write(part, [edge]);
    write("edges/character/char_shinji/operates.json", [edge]);
    const result = loadGraph(root);
    expect(result.errors.some((issue) => issue.expected.includes("one storage mode"))).toBe(true);
    expect(result.errors.some((issue) => issue.expected.includes(part))).toBe(true);
    expect(result.errors.some((issue) => issue.expected.includes("unique ID"))).toBe(true);
  });

  it("checks node ID, directory kind and exact edge source against storage ownership", () => {
    renameSync(join(root, pilot), join(root, "nodes/eva/typo.json"));
    renameSync(join(root, whole), join(root, "edges/character/char_rei.json"));
    const result = loadGraph(root);
    expect(result.errors.some((issue) => issue.expected.includes(pilot))).toBe(true);
    expect(result.errors.some((issue) => issue.expected.includes(whole))).toBe(true);
  });

  it("points to a broken node once instead of reporting false dangling edges", () => {
    const node = sample().nodes[0]!;
    write(pilot, { ...node, attributes: { ...node.attributes, role: "" } });
    expect(loadGraph(root).errors).toEqual([expect.objectContaining({
      entity: "char_shinji", path: "$.attributes.role", actual: "",
    })]);
  });

  it("diagnoses duplicate IDs across files even if placement also fails", () => {
    write("nodes/character/copy.json", sample().nodes[0]);
    write("edges/character/copy.json", sample().edges);
    const result = loadGraph(root);
    const duplicates = result.errors.filter((issue) => issue.expected.includes("unique ID"));
    expect(duplicates.map((issue) => issue.entity)).toEqual(["char_shinji", "char_shinji--pilots--eva_unit01"]);
    expect(duplicates[1]!.path).toBe("$[0].key");
  });

  it("reports the exact malformed file, unknown fields and both endpoints in one pass", () => {
    write("nodes/character/char_test.json", '{"key": "char_test",}');
    const { nodes, edges } = sample();
    write(pilot, { ...nodes[0], rogue: 7 });
    edges[0]!.source = "char_missing";
    edges[0]!.target = "eva_missing";
    write(whole, edges);
    const { errors } = loadGraph(root);
    expect(errors).toContainEqual(expect.objectContaining({
      file: join(root, "nodes/character/char_test.json"), entity: "char_test", path: "$",
      expected: expect.stringMatching(/JSON/), actual: expect.any(String),
    }));
    expect(errors).toContainEqual(expect.objectContaining({
      file: join(root, pilot), entity: "char_shinji", path: "$.rogue", actual: 7,
    }));
    for (const endpoint of ["source", "target"]) {
      expect(errors).toContainEqual(expect.objectContaining({
        file: join(root, whole), entity: edges[0]!.key, path: `$[0].${endpoint}`,
        expected: expect.stringMatching(/existing/), actual: edges[0]![endpoint as "source" | "target"],
      }));
    }
  });

  it("rejects repeated JSON keys including escaped names before a last-write-wins parse can hide them", () => {
    const encoded = JSON.stringify(sample().edges).replace('"notes":', '"no\\u0074es":"discarded","notes":');
    write(whole, encoded);
    const { errors } = loadGraph(root);
    expect(errors).toEqual([expect.objectContaining({
      entity: "char_shinji--pilots--eva_unit01", path: "$[0].attributes.notes", actual: "notes",
      expected: expect.stringMatching(/unique property at line 1/),
    })]);
  });

  it.each([{}, [], [null], "not JSON", "[/* no comments */]", "[false,]"])("requires non-empty arrays of strict edge records (%j)", (value) => {
    write(whole, value);
    expect(loadGraph(root).errors.some((issue) => issue.file === join(root, whole))).toBe(true);
  });

  it("rejects undiscovered, misplaced and obsolete files even outside node and edge directories", () => {
    write("nested/misplaced.json", {});
    write("notes.txt", "unrelated");
    const { errors } = loadGraph(root);
    expect(errors.map((issue) => issue.actual).sort()).toEqual(["nested/misplaced.json", "notes.txt"]);
  });

  it("reports a missing data directory or graph header with actionable paths", () => {
    const missing = loadGraph(join(root, "missing"));
    expect(missing.ok).toBe(false);
    expect(missing.errors[0]!.file).toBe(join(root, "missing"));
    rmSync(join(root, "graph.json"));
    expect(loadGraph(root).errors).toContainEqual(expect.objectContaining({
      file: join(root, "graph.json"), entity: "graph", actual: "<missing>",
    }));
  });
});
