import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { schemaFor } from "../schemas/reference.ts";
import { buildGraph } from "../src/graph/index.ts";
import { dataset } from "./fixtures.ts";

function invoke(script: string, args: string[], cwd = process.cwd()) {
  return spawnSync(process.execPath, [resolve(script), ...args], { cwd, encoding: "utf8" });
}

const cli = "src/cli/index.ts";

function query(...args: string[]): unknown {
  const result = invoke(cli, [...args, "--json"]);
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(result.stdout);
}

it("returns machine-readable stats, types and generated schema references", () => {
  const graph = dataset();
  expect(query("stats")).toMatchObject({
    nodes: graph.order, edges: graph.size, directed: graph.directedSize, undirected: graph.undirectedSize,
  });
  expect(query("types")).toMatchObject({
    nodes: expect.arrayContaining([expect.objectContaining({ kind: "eva" })]),
    edges: expect.arrayContaining([expect.objectContaining({ kind: "peer", undirected: true })]),
  });
  expect(query("schema", "pilots")).toEqual(schemaFor("pilots"));
});

it("returns individual records and traverses native incoming and outgoing edges", () => {
  const key = "char_shinji--pilots--eva_unit01";
  expect(query("node", "char_shinji")).toMatchObject({ key: "char_shinji", attributes: { kind: "character" } });
  expect(query("edge", key)).toMatchObject({ key, source: "char_shinji", target: "eva_unit01" });
  expect(query("neighbors", "char_shinji")).toContainEqual(expect.objectContaining({ key: "eva_unit01", kind: "eva" }));
  expect(query("incoming", "eva_unit01")).toContainEqual(expect.objectContaining({ key, undirected: false }));
  expect(query("outgoing", "eva_unit01")).not.toContainEqual(expect.objectContaining({ key }));
  for (const direction of ["incoming", "outgoing"]) {
    expect(query(direction, "magi_casper")).toContainEqual(expect.objectContaining({ kind: "peer", undirected: true }));
  }
});

it("ranks exact alias matches, supports surname aliases and caps results", () => {
  expect(query("search", "THIRD CHILD", "--limit", "1")).toMatchObject({ matches: [{ key: "char_shinji" }] });
  expect(query("search", "unit00", "--limit", "1")).toMatchObject({ matches: [{ key: "eva_unit00" }] });
  expect(query("search", "S2 engine", "--limit", "1")).toMatchObject({ matches: [{ key: "concept_s2_engine" }] });
  expect(query("search", "Shinji Ikari", "--limit", "1")).toMatchObject({ matches: [{ key: "char_shinji" }] });
  expect(query("search", "https://wiki.evageeks.org/Shinji_Ikari")).toMatchObject({
    matches: expect.arrayContaining([
      expect.objectContaining({ key: "char_shinji" }), expect.objectContaining({ key: "concept_depression" }),
    ]),
  });
  expect(query("search", "nagisa", "--limit", "1")).toMatchObject({ matches: [{ key: "char_kaworu" }] });
  expect(query("search", "missing-term-no-such-thing")).toEqual({ total: 0, matches: [] });
});

it("returns nonzero status and JSON diagnostics for missing entities and bad usage", () => {
  for (const args of [["node", "no_such_id"], ["edge", "unknown"], ["outgoing"], ["unknown"], ["search", "x", "--limit", "0"]]) {
    const result = invoke(cli, [...args, "--json"]);
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stderr)).toMatchObject({ error: expect.any(String) });
  }
});

it("builds reproducibly and leaves the last successful artifact intact on invalid input", () => {
  const cwd = mkdtempSync(join(tmpdir(), "evangeli-cli-"));
  try {
    cpSync("data", join(cwd, "data"), { recursive: true });
    const build = () => invoke("scripts/build-graph.ts", [], cwd);
    const artifact = () => readFileSync(join(cwd, "dist/graph.json"), "utf8");
    expect(build().status).toBe(0);
    const bytes = artifact();
    expect(buildGraph(JSON.parse(bytes)).order).toBe(dataset().order);
    expect(build().status).toBe(0);
    expect(artifact()).toBe(bytes);
    writeFileSync(join(cwd, "data/nodes/character/char_shinji.json"), "{");
    const validation = invoke("scripts/validate-graph.ts", ["--json"], cwd);
    expect(validation.status).toBe(1);
    expect(JSON.parse(validation.stdout)).toMatchObject({
      ok: false, errors: expect.arrayContaining([expect.objectContaining({ entity: "char_shinji" })]),
    });
    expect(build().status).toBe(1);
    expect(artifact()).toBe(bytes);
    expect(invoke(cli, ["stats"], cwd).status).toBe(1);
    expect(invoke(cli, ["schema", "character"], cwd).status).toBe(0);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
