import { formatIssue } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";

const result = loadGraph();
if (process.argv.includes("--json")) {
  const { ok, errors, warnings } = result;
  const counts = ok ? { nodes: result.graph.order, edges: result.graph.size } : {};
  console.log(JSON.stringify({ ok, ...counts, errors, warnings }, null, 2));
} else {
  for (const issue of [...result.errors, ...result.warnings]) console.error(formatIssue(issue));
  if (result.ok) console.log(`Valid graph with ${result.graph.order} nodes and ${result.graph.size} edges.`);
  console.log(`${result.errors.length} errors, ${result.warnings.length} warnings.`);
}
if (!result.ok) process.exitCode = 1;
