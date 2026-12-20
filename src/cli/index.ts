import { parseArgs } from "node:util";
import { listTypes, schemaFor } from "../../schemas/reference.ts";
import { formatIssue } from "../graph/index.ts";
import { loadGraph } from "../io/load.ts";
import { inspect, search, stats } from "./inspect.ts";

const help = `npm run graph -- <command> [argument] [--json]
  stats                       Counts and directionality
  types                       Registered node and edge kinds
  node <id> | edge <id>       Complete serialized record
  neighbors <id>              Adjacent nodes, once each
  incoming <id>               Inbound edges, including mutual links
  outgoing <id>               Outbound edges, including mutual links
  schema <kind|header|graph>  JSON Schema for one record or document
  search <query> [--limit N]  Names, aliases, IDs, kinds, roles and node links (default 20)`;

function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      json: { type: "boolean" },
      limit: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, ...args] = positionals;
  if (values.help || !command || command === "help") {
    console.log(values.json ? JSON.stringify({ help }) : help);
    return;
  }
  const print = (value: unknown) => console.log(JSON.stringify(value, null, values.json ? undefined : 2));
  const commands = ["stats", "types", "schema", "node", "edge", "neighbors", "incoming", "outgoing", "search"];
  if (!commands.includes(command)) throw new Error(`Unknown command "${command}". See graph --help.`);
  if (command !== "search" && values.limit !== undefined) throw new Error("--limit is only valid with search");
  const count = ["stats", "types"].includes(command) ? 0 : 1;
  if (command === "search" ? !args.length : args.length !== count) {
    throw new Error(`${command} expects ${count} argument(s). See graph --help.`);
  }
  const argument = args.join(" ");
  if (command === "types") {
    const types = listTypes();
    if (values.json) return print(types);
    for (const [section, entries] of Object.entries(types)) {
      console.log(section.toUpperCase());
      for (const { kind, description } of entries) console.log(`  ${kind.padEnd(20)} ${description}`);
    }
    return;
  }
  if (command === "schema") return print(schemaFor(argument));

  const result = loadGraph();
  if (!result.ok) {
    if (values.json) console.error(JSON.stringify({ errors: result.errors, warnings: result.warnings }));
    else for (const issue of [...result.errors, ...result.warnings]) console.error(formatIssue(issue));
    process.exitCode = 1;
    return;
  }
  if (command === "stats") return print(stats(result.graph));
  if (command === "search") {
    const limit = Number(values.limit ?? "20");
    if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Expected --limit to be a positive integer");
    return print(search(result.graph, argument, limit));
  }
  print(inspect(result.graph, command, argument));
}

try {
  run();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(process.argv.includes("--json") ? JSON.stringify({ error: message }) : message);
  process.exitCode = 1;
}
