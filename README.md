# Neon Genesis Evangeli-Graph

**[Explore the interactive 3D graph](https://evangelion.grantklassy.com/)**

Explore the characters, Angels, Evas and connections in *Neon Genesis Evangelion* (the 1995 TV series) and *The End of Evangelion*. The graph includes **unmarked spoilers**. You can also query the dataset from the command line.

Version 4 adds [TV appearances](docs/appearances.md) and [story milestones](docs/milestones.md) for all 20 characters. The 90 nodes and 292 connections keep their keys. See the [schema migration](docs/migration.md) for changes to the downloadable graph.

## Explore in 3D

Shinji stays at the center. The graph slowly turns at the default zoom and farther out. Hover over a node, select it or zoom in to stop the rotation. The pause button switches automatic rotation off. If you prefer reduced motion in your system settings, the graph starts still.

Drag to orbit, scroll or pinch to zoom, and select a node for its details, EvaGeeks link and connections. Select a connection to follow it. Use the search icon or press `/` to search by name, alias or [shortcode](web/shortcodes.ts). Press `Escape` to clear the selection. The framing icon resets the view.

Shortcodes appear inside the nearer nodes. Each character and Eva has its own [color palette](web/presentation.ts). Bands in a second color identify the Evas, including green on purple for Unit-01. Larger character nodes appear in more TV episodes. Other nodes grow with their number of connections. Timelines distinguish the TV ending from episodes 25′ and 26′ of *The End of Evangelion*.

The React viewer uses Three.js, React Three Fiber and Drei. It prefers WebGPU and supports WebGL2 (`?backend=webgl2` forces it). Zustand tracks the current selection. Rapier 3D settles the graph at build time, so users open the same layout without downloading a physics engine.

## Start here

Use Node.js 26 or Node.js 24.12+ on the 24.x line, with npm.

```sh
npm ci
npm run check
npm run dev
```

`npm run build` produces the static site in `dist/` using Vite. Use `npm run preview` to serve it. To test the built viewer, run `npx playwright install chromium` once and then `npm run test:e2e`.

`check` runs strict type checking, data validation, Vitest and a deterministic build. Run the parts independently with `npm run typecheck`, `npm run validate`, `npm test` and `npm run build`.

## GitHub Pages

Each push to `main` runs [Check graph and publish Pages](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/actions/workflows/check.yml). Once the checks pass, GitHub Actions publishes the contents of `dist/` to GitHub Pages at [evangelion.grantklassy.com](https://evangelion.grantklassy.com/).

The build copies [CNAME](CNAME) into `dist/`. GitHub Actions deployments use the custom domain configured in [Pages settings](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/settings/pages). In Cloudflare, the `evangelion` CNAME should point to `grantklassy.github.io` with proxying off.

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
