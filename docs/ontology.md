# Evangelion ontology

The dataset covers the 26 TV episodes and *The End of Evangelion*. It includes spoilers. Run `npm run docs` to refresh the tables after changing a schema.

## Shared contract

`data/graph.json` holds Graphology options, `schemaVersion: 4`, the graph ID, title, source and tag definitions. A tag definition has an ID and display name. Graph, node and edge attributes accept optional namespaced JSON under `extensions`, such as `research.notes`. Values must use finite numbers and exclude `__proto__` at every depth.

A **node** has a stable `key` and `attributes`. Each node requires `kind`, `displayName` and one `evageeks` article URL. Use `aliases` for additional names, including surnames. Names and aliases must be unique after Unicode normalization, case folding and removal of spaces, periods, underscores, hyphens and apostrophes. For example, a single `Unit-01` label covers searches for `unit01` and `Unit 01`.

An **edge** has a stable `key`, two existing node keys in `source` and `target`, and `attributes` containing a `kind`. Set `undirected: true` for ↔ and store the smaller key first. Omit the flag or use `false` for →. Read the type from `attributes.kind` because some keys retain an older type name.

An **EvaGeeks reference** is a direct HTTPS link such as `https://wiki.evageeks.org/Shinji_Ikari`. A related character or episode page can cover a topic without its own article. Edges can include an `evageeks` link when there is a specific reference. Keep commentary out of records.

### Reveal thresholds

Use `revealedAt` for an episode (`{"kind":"ep","episode":17}`, integer 1–26) or the finale (`{"kind":"eoe"}`). The finale gate opens with the film or TV episode 25 onward by the original convention. Ungated nodes are open from the start. The CLI returns full records.

- Each edge inherits both endpoint restrictions. An explicit threshold cannot precede either endpoint in source order (episodes 1–26, then finale). Both `identity_reveal` and `eliminated` require a threshold and an EvaGeeks link.
- A designated Child has one `child` tag in the character’s `tags` array. It inherits the character gate and can add a threshold of its own, as Toji’s does at episode 17. Omit the array for other characters.

### Character timelines

Every character has two arrays.

- `appearances` lists TV episode numbers in strictly increasing order. Include at least one episode. Count each episode once, even if the character appears in several scenes. The first and last entries give their first and last TV appearances. See [appearance sources and counting rules](appearances.md).
- `milestones` records events in episode order. Each entry has an `episode` and a brief `label`. Use integers 1–26 for TV, then the strings `"25′"` and `"26′"` for the two parts of *The End of Evangelion*. Use `[]` when there are no additional events.

These fields describe what the audience sees. A flashback may show an earlier event, and an appearance may precede a character’s identity reveal. Keep `revealedAt` independent of the timeline.

## Registry

Read a comma-separated group as alternatives. Each line in a cell is one allowed source and target combination. For a full JSON Schema, run `npm run -s graph -- schema <kind> --json`. Use `header` for metadata and `graph` for the complete export. The integrity rules below also apply.

<!-- registry:start -->
### Node kinds

| Kind | Meaning | Additional fields (optional marked with ?) |
| --- | --- | --- |
| `angel` | A numbered Angel in the TV and film sequence, including humanity. | number |
| `character` | An individual member of the cast, including Pen Pen. | role, appearances, milestones, tags? |
| `concept` | An event, theme, phenomenon, object or idea. |  |
| `eva` | A numbered Evangelion unit or the Mass Production series. | number |
| `family` | A lineage shared by at least two cast members. |  |
| `location` | A physical place, installation or subspace. |  |
| `magi` | One of the three Magi supercomputers, carrying a personality aspect. | personality |
| `organization` | A government, agency, committee or other organized body. |  |

### Edge kinds

| Kind | Meaning | Permitted pairs |
| --- | --- | --- |
| `activity_at` | An action or duty at a site, distinct from physical containment. | character, eva, organization → location |
| `afflicts` | A psychological condition or dilemma weighing on a character. | concept → character |
| `angel_sequence` | An Angel immediately precedes the next numbered Angel. | angel → angel |
| `attacked` | An Angel assaults a site, unit or character. | angel → location, eva, character |
| `caused` | A trigger or contributing circumstance leads to an event or effect. | angel, character, concept, eva, location, organization → concept |
| `eliminated` | An Eva receives credit for defeating an Angel, possibly jointly. | eva → angel |
| `governs` | A Magi computer takes part in governing an institution or city. | magi → location, organization |
| `identity_reveal` | A revealed identity, origin, host, soul or personality connection. | angel, concept → angel<br>character → angel, character, eva<br>eva → angel, character<br>magi → character |
| `located_in` | Physical location or containment, from occupant to containing place. | angel, concept, eva, location, organization → location |
| `manifests` | A phenomenon and an entity that projects it. | concept → angel, character, eva |
| `member_of` | Membership in a family or organization. | character → family, organization<br>eva → organization |
| `operates` | A character directly operates a Magi computer or commandeers an Eva. | character → magi, eva |
| `peer` | Two individual Eva units or two Magi computers in the same set. | eva ↔ eva<br>magi ↔ magi |
| `pilots` | A character is an assigned pilot of an Eva. | character → eva |
| `related_to` | A personal, thematic or operational connection in source order. | angel, eva → concept<br>character → angel, character, concept, eva<br>concept → angel, character, concept, eva, location<br>location → organization<br>organization → character, concept, organization |
<!-- registry:end -->

## Constraints across records

- A **family** needs at least two distinct incoming `member_of` edges.
- **Angels** have unique consecutive integer numbers starting at 1, up to 18. Every adjacent pair must have one forward `angel_sequence` edge, with none out of the last Angel. The viewer (`audience_you`) is a finale-gated concept with an identity reveal to Angel 18.
- **Eva** designations are unique nonnegative integers. Number 99 stands for the Mass Production series and cannot be a `peer`. The peer set connects every pair of units 00–04. Co-victories have one `eliminated` edge per credited unit. An assigned Child needs a `pilots` edge, except Kaworu. His temporary control is an `operates` edge.
- **Magi** personalities are individually unique and restricted to Woman, Scientist and Mother. Each computer has two distinct mutual links, forming the triad.
- **Containment** is acyclic among locations. Multiple places, affiliations, attackers or contributors can be meaningful. Cycles across the rest of the graph are allowed, including an Angel attacking a unit that defeats it.
- **Multiplicity** allows different kinds between the same two nodes. Keep one fact of a kind per pair, even in reverse narrative order. Causal and containment facts use ordered pairs. Repeated `attacked` facts for one pair require distinct explicit `incident` values on every record, using episode or finale objects. The incident is when the attack happened, independent of when it is revealed.
- **Self-references** are supported by the engine. All current kinds describe distinct endpoints. A future rule must explicitly opt into loops and specify their meaning.

All three Impacts are concepts. Use `related_to` for a connection without a more precise kind. Its direction preserves the stored order. A link of this kind conveys association alone. See the [migration guide](migration.md) for the v2 mapping.
