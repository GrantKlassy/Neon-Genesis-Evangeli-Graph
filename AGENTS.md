# Working on Evangeli-Graph

Maintain a portable, typed dataset for the 1995 TV series and *The End of Evangelion*. Keep labels concise and link to EvaGeeks for context. Keep the 3D viewer in `web/` and layout generation in `scripts/layout.ts`. Keep rendering and layout fields out of the portable dataset. The site uses static hosting.

## Start small

1. Check `git status --short`. Preserve other work and the 0BSD license.
2. Use Node 26 or 24.12+ on the 24.x line. Install the locked dependencies with `npm ci`.
3. Search before creating a record. Inspect just the relevant files and the [ontology](docs/ontology.md). The search command covers IDs, kinds, names, roles, aliases and node article links. Exact names rank first.
4. Edit canonical JSON under `data/`. Run `npm run validate` during an edit and `npm run check` before finishing. For viewer changes also run `npm run test:e2e` on the production build.

```sh
npm run -s graph -- search "Third Child" --limit 5 --json
npm run -s graph -- node char_shinji --json
npm run -s graph -- outgoing char_shinji --json
npm run -s graph -- incoming eva_unit01 --json
npm run -s graph -- neighbors eva_unit01 --json
npm run -s graph -- edge char_shinji--pilots--eva_unit01 --json
npm run -s graph -- types --json
npm run -s graph -- schema character --json
npm run -s graph -- schema pilots --json
npm run -s graph -- stats --json
npm run -s validate -- --json
```

The CLI loads canonical records on each run. `types` and `schema` also work on a broken dataset. For a missing endpoint, search for the exact ID in `data/` with `rg -F`. Incoming and outgoing queries include mutual links. Neighbors appear only once.

## Choose the representation

- Give an independently identifiable, discoverable participant its own node. A shared lineage with multiple members is a family.
- Express a fact about two entities as an edge. Put relationship-specific links and timing there. A named event with its own relationships can be a concept node.
- Keep aliases, surname spellings and tags on their owner. Use a typed field for shared vocabulary. Optional `extensions` accepts namespaced JSON, such as `{"research.notes":{"reviewed":true}}`. Never hide node references, adjacency, reverse indexes or rendering settings there.
- Do not create new links just because a name appears in prose. Check the supporting source and preserve ambiguity when necessary.

## Add a node

1. Inspect `npm run graph -- schema <kind>` and an existing record of that kind. Pick a stable lower-snake-case key with at least two components. Existing prefixes include `char_`, `loc_`, `org_`, `eva_` and `angel_`. Keep existing keys across label, spelling and directory changes. Never derive a key at runtime from a name or path.
2. Write `data/nodes/<kind>/<key>.json` with exactly `key` and `attributes`. Supply `attributes.kind`, `displayName`, one full `evageeks` article URL and the kind-specific fields. Use `aliases` only for alternate names. Avoid repeating names or roles. Omit prose.
3. For characters, record [TV appearances](docs/appearances.md) and [milestones](docs/milestones.md) separately. Add a palette for each character and Eva in `web/presentation.ts`. Give every new node a unique code in `web/shortcodes.ts`.
4. Record reveal timing in `revealedAt`. Check tag and relationship rules. Add supported edges in their owners' files. A deliberately isolated node produces a review warning.

## Add an edge

1. Confirm both keys, their actual kinds and existing connections. Use `schema <kind>` to check direction and permitted endpoint pairs. Prefer a precise relationship. For mutual links put the smaller key first and set `undirected` to `true`.
2. Choose a globally unique, persistent ID. Start with `<source>--<kind>--<target>`. A distinct repeat may use an immutable qualifier such as `--ep02`. Avoid array positions and random values. Keep existing IDs even after reclassification. Read the type from `attributes.kind`.
3. Append one serialized edge to `data/edges/<source-kind>/<source>.json`. Create the array if needed. Include `key`, `source`, `target` and `attributes` with `kind`. A specific citation goes in `evageeks` as a URL. Never add an automatic inverse. Keep entries sorted by key for review.
4. Different kinds can share a pair. Repeated attacks require distinct `incident` episode or finale values on **all** attacks for that pair. No current kind allows a self-loop. Preserve both endpoint gates. Include timing and a link on `eliminated` and `identity_reveal` edges.
5. If a source becomes unwieldy, move all its edges to arrays in `data/edges/<source-kind>/<source>/<edge-kind>.json`. Remove the unsplit file and empty arrays. Keep all keys intact. Compare builds before and after a pure partition change.

## Extend schemas

- Node kinds live in `schemas/nodes/<kind>.ts`. Create a strict Zod object with a literal discriminator, `nodeFields`, any additional fields and a description. Register it in `schemas/nodes/index.ts`. The central `schemas/registry.ts` re-exports the node union. Update affected edge endpoint maps.
- Edge kinds live in `schemas/edges/<kind>.ts`. Follow `pilots.ts` or `attacked.ts`. Use `edgeSchema`, add typed fields with `safeExtend`, describe the meaning and declare the source-to-target kind map. Mark mutual links explicitly. The default `uniqueBy` is `pair`. Use `orderedPair` for distinct directional facts or `incident` with a typed episode or finale field for repeated occurrences. Register the definition in `schemas/registry.ts`.
- Reuse `schemas/shared/` for nested shapes. Keep closed objects strict. Infer types with Zod and preserve discriminated narrowing. Put semantic duplicate and cross-record checks in `src/domain/`. Document and test any new loop, multiplicity, cycle or cardinality policy. Graphology owns graph storage, traversal and serialization.
- Add valid data and negative tests for each change. Run `npm run docs` to regenerate the marked tables in `docs/ontology.md`. Update the surrounding explanations manually. `npm run graph -- schema graph` generates a machine-readable reference. Runtime checks remain authoritative.

## Version changes and verification

`data/graph.json` holds only options and graph attributes. `schemas/graph.ts` defines the current version and record envelopes. Use optional fields for compatible extensions. For a breaking change, preserve a recoverable input snapshot, inventory IDs and facts, increment the schema version in both places and migrate every affected record together. Keep a focused transform or audit in `migrations/`, document ambiguities and intentional differences in `docs/migration.md`, and test invalid versions. Reconcile content, references, nested fields and directions in addition to counts. Remove obsolete representations after verification.

`npm run verify:migration` checks the historical conversions through v4 against the v2 Git snapshot at `fc970b5` in a clone with history. Do not refresh its fingerprints or add new entities to the archived annotations. Ordinary additions can intentionally differ from that baseline.

`npm run check` runs TypeScript, validation, Vitest and the build. Fix reported file paths and entity keys, then rerun for graph-wide issues. Review warnings separately. `dist/graph.json` is generated, ignored and never edited by hand. Leave Node filesystem APIs in `src/io/` and command entry points. Keep `src/graph/index.ts` and its dependencies portable. See [architecture](docs/architecture.md) for the full build path.
