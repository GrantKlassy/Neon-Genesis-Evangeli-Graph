# Architecture

## Ownership

The editable dataset lives entirely under `data/`. All files are UTF-8 JSON. A new record is discoverable by its key without updating an index.

| Location | Contents |
| --- | --- |
| `data/graph.json` | Graphology options and graph-level attributes, including the schema version |
| `data/nodes/<kind>/<id>.json` | One serialized node with its own key |
| `data/edges/<source-kind>/<source>.json` | An array of serialized edges owned by one source |
| `data/edges/<source-kind>/<source>/<edge-kind>.json` | Optional replacement for the single array when a source grows large |
| `schemas/` | Zod shapes, discriminator registries, endpoint rules and JSON Schema generation |
| `src/graph/` | Browser-safe graph assembly, diagnostics, inferred types and native export |
| `src/domain/` | Relationship semantics, name uniqueness and canon-specific graph checks |
| `src/io/` | Node-only file discovery, strict parsing, placement validation and atomic writes |
| `src/cli/`, `scripts/` | Read-only inspection, build, validation and documentation entry points |
| `migrations/` | Release-specific reconciliation tools and historical source annotations |
| `web/` | 3D scene, interactive labels, selection, search and details |
| `scripts/layout.ts` | Deterministic layout generation with Rapier 3D |
| `.generated/` | Validated graph and positions served in development and copied by Vite |
| `dist/` | Static site, including the portable `graph.json`, ignored by Git |

IDs are opaque after assignment. Changing a label or moving a record leaves its key intact. Node and edge keys share a uniqueness check. A directed edge belongs to its source. The lower key under JavaScript string ordering owns an undirected pair. The other endpoint never stores a copy. Choose either one file or kind partitions for each source. Delete empty groups.

## From JSON to Graphology

1. `loadGraph()` in `src/io/load.ts` discovers files in sorted order. Native JSON parsing rejects invalid syntax. A token pass detects duplicate names, including escaped spellings. Only regular JSON files belong in the tree.
2. Zod checks the header, each node, each edge array and each edge. Validation retains origins with a file, record key and JSON path. Placement follows the declared keys and the source node's actual kind. Directory names never assign identity.
3. `src/graph/validate.ts` checks uniqueness, both endpoints, direction, allowed kinds and semantic constraints before inserting any data. The transient lookup maps are for validation only. Graphology alone maintains adjacency.
4. `assemble()` imports sorted records into a mixed Graphology `MultiGraph` without merging. Every edge has a caller-supplied key. The engine supports loops and parallel edges. The [ontology](ontology.md) decides which facts are legal.
5. Domain checks use Graphology queries for cardinalities. A separate directed Graphology projection of location containment uses [willCreateCycle](https://graphology.github.io/standard-library/dag.html) to identify the closing edge. Other cycles stay intact. Errors prevent the build. An isolated node produces a warning.
6. `serializeGraph()` checks the shape of Graphology's native `export()` result and sorts both arrays by key. The writer emits two-space JSON with a final newline through a temporary sibling and rename. Dates, absolute paths and generated IDs never enter the document.

When shape or reference errors prevent safe construction, fix those first and rerun validation for graph-wide diagnostics. A failed build leaves the previous output in place. Rely on exit status to check freshness. `npm run -s validate -- --json` returns separate error and warning lists with actual values.

## Static viewer

The build loads the validated graph and stores node positions separately in `positions.json`. Springs pull linked nodes together, repulsion spreads them out and Rapier colliders keep them apart in the initial view. The viewer imports the same graph into Graphology, uses its node IDs to join the two files and queries the live graph for neighbors and edge direction. Shinji has a fixed body at the origin. The camera orbits and zooms about that origin, including during selection and resizing. At the default zoom and farther out, the camera orbits automatically when idle unless paused or reduced motion is preferred. [Shortcodes](../web/shortcodes.ts) sit inside nodes on the camera side of the plane through Shinji. The viewer projects spheres in depth order and hides text obscured by closer spheres or too small to read. Full names remain accessible on the node buttons and in search.

[Presentation settings](../web/presentation.ts) define a sphere color and accent for each character and Eva. The Eva accent wraps around the sphere in two bands. The TV episode count maps linearly to a radius of `17 + 18 × count / 26` before viewport scaling. Other nodes use graph degree with a capped radius. The build uses these radii to size the colliders. The viewer derives introductions and last TV appearances from the same arrays as the character sizes and interleaves them with [story milestones](milestones.md).

## Consumers

The reusable entry point `src/graph/index.ts` has no Node filesystem dependencies. A browser project can bundle this TypeScript entry point and pass parsed JSON to it. Consumers that trust the built artifact can use `Graph.from(document)` directly with Graphology. A bare graph created with default options may reject parallel edges, so honor the options in the document.

```ts
import { buildGraph, serializeGraph, validateGraph } from "./src/graph/index.ts";

export function inspectDocument(document: unknown) {
  const result = validateGraph(document);
  if (!result.ok) return result.errors;
  return result.graph.neighbors("char_shinji");
}

export function checkedCopy(document: unknown) {
  return serializeGraph(buildGraph(document));
}
```

`validateGraph` returns a discriminated result with diagnostics. `buildGraph` throws on failure. Both paths enforce the same reference and domain rules as the file loader. If a consumer mutates a Graphology instance, call `validateGraph(graph.export())` to recheck all semantics. Native export alone does not perform domain validation.

## Evolution

The concrete schemas are strict Zod objects. Shared name, link, tag and reveal schemas keep common vocabulary consistent. Each edge definition pairs a schema with allowed endpoint kinds. The two discriminated unions drive TypeScript inference, runtime parsing, CLI introspection and the generated reference tables. The [Zod JSON Schema exporter](https://zod.dev/json-schema) covers local shapes. Cross-field refinements and graph-wide checks still require `npm run validate`.

Use optional typed fields for compatible additions. Reserve namespaced `extensions` for validated JSON that has no graph relationships of its own. Introduce a new schema version for incompatible storage or meaning changes. Retain the original revision and a reconciliation method, migrate all affected records as a unit and test old-version rejection. See [AGENTS.md](../AGENTS.md) for the edit sequence.
