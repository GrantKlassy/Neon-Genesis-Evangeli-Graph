import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { graphJSON, type CanonGraph } from "../graph/index.ts";

export function writeGraph(graph: CanonGraph, destination = "dist/graph.json"): void {
  const json = graphJSON(graph);
  mkdirSync(dirname(destination), { recursive: true });
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, json, "utf8");
    renameSync(temporary, destination);
  } finally {
    rmSync(temporary, { force: true });
  }
}
