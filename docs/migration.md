# Graph migrations

## Version 3 to 4

The [v3 source](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/tree/a886c13e3b46277b8d0e82da36e87b1c58d937d4) remains in Git. Version 4 retains all 90 node keys, 292 edge keys, endpoints, directions, reveal thresholds and five Child tags.

All 20 characters now carry `appearances` and `milestones`. Read [the timeline contract](ontology.md#character-timelines) before using either field. The nine `dies-by-end-of-series` tags and their shared definition have been removed. A single status conflated deaths, Instrumentality and ambiguous outcomes. The new records distinguish events shown in the TV series from events in the film. A later appearance can be a flashback or a vision.

Run `npm run verify:migration` in a clone containing `fc970b5`. The [audit](../migrations/verify-v2.ts) checks the historical fingerprints, reconstructs v3 from v2 and compares all inherited fields with v4 after accounting for the version and retired tag. Validation checks the new timeline arrays separately. See [appearance sources](appearances.md) for provenance. The audit leaves the working tree untouched. Future data edits can intentionally diverge from this release. For routine validation use `npm run check`.

## Version 2 to 3

The [v2 source](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/tree/fc970b53796d10c4a1b5ba2dbb20e13284894fbf) remains in Git. Version 3 retains all 90 node IDs and all 292 edge IDs, endpoint pairs and directions (279 directed, 13 mutual). It keeps all 61 node and 209 edge reveal gates, the character tags, unit and Angel numbers, and Magi personalities.

### Reading v3

- Read `attributes.displayName` for the label and `attributes.evageeks` for the full article URL. Nodes now have one name and optional aliases. Surname spellings and distinct shortcodes are searchable alongside roles. Search treats `Unit-01`, `Unit 01` and `unit01` alike.
- The nested `identity` and `surname` objects, duplicate `name`, notes, tag descriptions and endpoint shortcode pairs are gone. Character roles are shorter. The Angel introduction strings repeated reveal timing, with episode 1 implicit for Sachiel.
- Every node links to EvaGeeks. Some link to a related page, such as [Episode 06](https://wiki.evageeks.org/Episode_06) for Operation Yashima. Node links favor the subject's article over an episode citation. Edges keep the URL from `revealedAtSource` when available. The [migration](../migrations/verify-v2.ts) lists replacements for missing pages. Prose and inherited-source explanations are omitted.
- Use `attributes.kind` to filter records. Old IDs stay valid, including IDs with an earlier kind in the middle. The new types deliberately group some distinctions that were separate in v2.

| v2 kinds | v3 kind | Records after grouping |
| --- | --- | ---: |
| `audience`, `event`, `concept` | `concept` | 25 |
| `member_of_family`, `member_of_org` | `member_of` | 23 |
| `eva_peer`, `magi_link` | `peer` | 13 |
| `angel_encounter`, `angel_lore`, `concept_link`, `equipment_link`, `event_context`, `institutional_link`, `motif`, `relationship`, `scenario` | `related_to` | 101 |

Other kinds retain their names. The [ontology](ontology.md) describes all 8 node kinds and 15 edge kinds.

## Historical migration from schema v1 to Graphology v2

### Source inventory

The starting revision [d7a5029](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/tree/d7a5029a0225d298d7e02ae3ef66b271658aefa5) contained only the 0BSD license, `graph.json` and `graph.schema.json`. The working tree was clean. The JSON document passed its draft 2020-12 schema. A checksum-verified archive was made outside the checkout before edits. The original files remain recoverable from Git.

| Original file | SHA-256 |
| --- | --- |
| `graph.json` | `38e3d418d1557a2524d23d077b347707a2358598cce84f9e542ec2a0d48da2a1` |
| `graph.schema.json` | `854e2ef684fd018e3d647210163237adfff178b39e2204317ca929715226fb24` |
| `LICENSE` | `330428b9f2b8012404c9ebbb9c2025b55e5982dd802a001e0ed6d9efdbe2afef` |

Version 1 held an object keyed by stable node IDs, a flat array of unkeyed `from` and `to` records, the graph ID, title, source, two tag definitions and the local schema pointer. It already materialized the older generator's edges. All references resolved. There were 80 distinct sources and no isolated nodes, self-loops, duplicate ordered pairs or same-direction parallel edges. Two pairs carried independent opposite facts, Leliel with Unit-01 and Armisael with Unit-00.

The previous website and dependencies had already been removed. The parent revision [683b83e](https://github.com/GrantKlassy/Neon-Genesis-Evangeli-Graph/tree/683b83e9890be202dc87ebc077d41377a1ff0aac) supplied context. In particular, `src/graph/evangelion.ts` explained generated links, `src/graph/types.ts` and `src/graph/index.ts` explained endpoint, family and spoiler rules, and `src/genesis/` and the old unit tests clarified shortcode and tag semantics. Running that generator in isolation and comparing every field confirmed the v1 file already included its complete node and edge tables, all 94 identity entries, both tag definitions and graph metadata. No application code, layouts or dependency manifests were restored. The original license is unchanged.

### Mapping and counts

**90 nodes became 90 serialized nodes.** Each former object key became the exact Graphology `key`. The record became `attributes`. No entity was merged, added or dropped. The ten node kinds and their counts are unchanged.

| Kind | Count | Kind | Count |
| --- | ---: | --- | ---: |
| angel | 18 | audience | 1 |
| character | 20 | concept | 21 |
| eva | 6 | event | 3 |
| family | 2 | location | 10 |
| magi | 3 | organization | 6 |

The 90 primary identities and four nested surname identities preserve all 94 shortcodes, 214 alias entries, 79 EvaGeeks article slugs, identity categories, display names and notes. Identity notes and entity notes are separate even when similar. Surnames for Asuka, Rei, Misato and Kaworu are spelling records without independent links. The two family nodes already have explicit membership edges. Roles, Angel introduction strings, numbers, Magi personality fragments, the viewer and the original concept/event split were preserved. Tag definitions are graph metadata. All five Child tags and nine death tags remain on the 11 tagged characters.

**292 edges became 292 keyed edges.** `from` became `source` and `to` became `target`. Initial keys use `<source>--<kind>--<target>` with no array positions. Every stored key is persistent after assignment. The 262 ordered shortcode tuples matched the endpoint identities exactly and were retained. The other 30 structural records had none. All 61 node gates and 209 edge gates retain their original source strings, including indirect citations. Spoiler restrictions also propagate from both endpoints.

The following 13 original edge kinds kept their names and counts.

| Kind | Count | Kind | Count |
| --- | ---: | --- | ---: |
| afflicts | 20 | angel_sequence | 17 |
| attacked | 18 | caused | 11 |
| eliminated | 17 | identity_reveal | 17 |
| located_in | 19 | magi_link | 3 |
| manifests | 8 | member_of_family | 5 |
| member_of_org | 18 | pilots | 4 |
| relationship | 30 | **Subtotal** | **187** |

The 105 edges called `generic` were reviewed by endpoint and note. Each was classified once, preserving both endpoint identities and every note. The table summarizes those classifications.

| Replacement | Count | Basis in the source |
| --- | ---: | --- |
| activity_at | 14 | Operations, visits and actions at a place |
| angel_encounter | 5 | A character handles, confronts or names an Angel |
| angel_lore | 4 | Angel origins, substances and prophecy |
| concept_link | 6 | Thematic or mechanical ties between ideas |
| equipment_link | 24 | Lance, engine, plugs, knife or a copied control pattern |
| eva_peer | 10 | Complete pair set of units 00–04 |
| event_context | 9 | Participants, objects, sites, survivors and instigators |
| governs | 6 | Three Magi voting on NERV and Tokyo-3 operations |
| institutional_link | 8 | Org succession, oversight, fronts, branches or intervention |
| motif | 5 | Yebisu, watermelons or the recurring berserk state |
| operates | 4 | Ritsuko's three consoles and Kaworu taking control of Unit-02 |
| scenario | 10 | Plans, prophecies, objectives and Sound Only |
| **Subtotal** | **105** | **25 edge kinds overall** |

Of the 292 edges, 279 preserve the exact authored direction. All three Magi links were explicitly reciprocal in their notes. The old generator also described the ten blank-note Eva pairs as an unordered roster excluding Mass Production. These 13 use native `undirected: true`. Only Melchior–Balthasar needed its storage order reversed, putting `magi_balthasar` first. No inverse edges were added. Narrative order for `relationship`, `identity_reveal` and other associations remains meaningful for provenance even where the real-world relation could be mutual. Edge order in the file is no longer significant.

### Information separated from semantic data

The source identities carried ordered color triples, some representing suits or equipment, others purely editorial. Every edge had a positive weight constant per v1 kind. The old implementation identified it as a layout parameter. [v1-annotations.json](../migrations/v1-annotations.json) records all triples by shortcode (primary, then both secondary values) and all 14 weights by original kind. This historical source material allows exact reconstruction without requiring any current or future entity to carry presentation fields. It contains no node descriptions or adjacency. Only the migration audit reads it. Descriptive color references in original prose remain verbatim.

The graph ID, title, source and tag definitions moved into graph attributes. The old schema pointer was replaced by Zod and the explicit version was advanced to 2. The two original root JSON files were removed after reconciliation.

### Interpretive limits

- The Lance node and the Unit-00 edges name Rei as the thrower. The Lance identity note names Asuka. Both accounts survive verbatim. The Tabris and Kaworu notes also differ on who requested the killing.
- Both Matsushiro and NERV-2 are called the Second Branch in the source. They retain distinct IDs and locations. Third Impact remains a concept even though First and Second Impact are events.
- `caused` includes Antarctica as context for Second Impact. `identity_reveal` includes relationships such as Toji and Bardiel mediated by an Eva. These labels carry the author's broad meaning. Kaworu's designation as a Child and his temporary control of Unit-02 do not establish a regular pilot assignment.
- Narrative references in biographies, aliases and citations were preserved as text. The migration did not infer new facts from mentions or adjudicate lore against external sources. The supplied structured topology and the earlier generator agree on the structural pairs.

### Reconciliation

The build was compared with the original object one record at a time, including nested attributes, order within arrays, source strings, all edge directions and the one documented endpoint swap. No source fields were left unmatched. `node migrations/verify-v1.ts` repeats this check on the pinned v2 snapshot. It reconstructs v1, sorts object keys and sorts the original edge list by `(from, kind, to)`. Its digest must equal the independently recorded pre-migration digest. A second digest checks every migrated edge key, endpoint, v2 classification and direction. Reordering records or inserting a new fact can never disguise a changed record by preserving totals.

This audit compares a specific release. Intentional later changes to the dataset will diverge from that snapshot. Routine CI uses structural checks and targeted [migration regressions](../tests/migration.test.ts) so that the graph can grow. Keep the historical fingerprints immutable.

To inspect the exact original source in a clone containing the original commit, use a separate directory.

```sh
snapshot=$(mktemp -d)
git archive d7a5029a0225d298d7e02ae3ef66b271658aefa5 | tar -xf - -C "$snapshot"
sha256sum "$snapshot"/graph*.json "$snapshot"/LICENSE
```
