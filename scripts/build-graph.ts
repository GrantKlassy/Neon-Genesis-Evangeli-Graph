import { formatIssue } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";
import { writeGraph } from "../src/io/write.ts";

const result = loadGraph();
for (const issue of [...result.errors, ...result.warnings]) console.error(formatIssue(issue));
if (result.ok) {
  writeGraph(result.graph);
  console.log(`Built dist/graph.json with ${result.graph.order} nodes and ${result.graph.size} edges.`);
} else {
  process.exitCode = 1;
}
