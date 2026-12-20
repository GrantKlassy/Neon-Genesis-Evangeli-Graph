# Neon Genesis Evangeli-Graph

A typed graph of *Neon Genesis Evangelion* (the 1995 TV series) and *The End of Evangelion*. The data includes **unmarked spoilers**. This repository maintains the dataset, schemas and inspection tools.

Version 3 uses one display name and one [EvaGeeks](https://wiki.evageeks.org/) link per node. The 90 nodes and 292 connections keep their keys. Consumers moving from v2 should read the [field and type changes](docs/migration.md).

## Start here

Use Node.js 26 or Node.js 24.12+ on the 24.x line, with npm.

```sh
npm ci
npm run check
```

`check` runs strict type checking, data validation, Vitest and a deterministic build. Run the parts independently with `npm run typecheck`, `npm run validate`, `npm test` and `npm run build`.

## Inspect the data

```sh
npm run graph -- stats
npm run graph -- types
npm run graph -- search "Third Child" --limit 5
npm run graph -- node char_shinji
npm run graph -- edge char_shinji--pilots--eva_unit01
npm run graph -- neighbors char_shinji
npm run graph -- incoming eva_unit01
npm run graph -- outgoing char_shinji
npm run graph -- schema pilots
npm run -s graph -- schema graph --json
npm run -s validate -- --json
```

Use `-s` to suppress npm's banner and `--json` for machine output. Incoming and outgoing results both include mutual links. The CLI reads the source files directly.

## Edit and consume

Edit `data/graph.json`, `data/nodes/<kind>/<id>.json` or `data/edges/<source-kind>/<source-id>.json`. Preserve keys when labels change. Use the [agent guide](AGENTS.md) for additions and `npm run docs` to refresh the [ontology](docs/ontology.md) after schema changes.

`npm run build` generates the complete [Graphology document](https://graphology.github.io/serialization.html) in `dist/graph.json`. Import it directly in an ES module after building.

```js
import { readFileSync } from "node:fs";
import Graph from "graphology";

const graph = Graph.from(JSON.parse(readFileSync("dist/graph.json", "utf8")));
console.log(graph.outNeighbors("char_shinji"));
```

See [architecture](docs/architecture.md) for the browser-safe TypeScript API and [migration](docs/migration.md) for provenance, counts and the one-time `npm run verify:migration` audit in a clone with Git history.

[0BSD license](LICENSE) · Copyright © 2026 Grant Klassy
