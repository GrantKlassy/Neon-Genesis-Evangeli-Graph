# Evangelion ontology

The source covers the 26 TV episodes and *The End of Evangelion*. It includes commentary, interpretations and spoilers. The Rebuild continuity is outside this dataset. Every table row below comes from a registered schema. Run `npm run docs` after editing a kind, then check the prose for new domain rules.

## Shared contract

`data/graph.json` supplies the Graphology options and graph attributes. Schema version 2 requires an `id`, `title`, `source` and `tagDefinitions` for Child and death status. Each definition has its literal ID, display name and description. Death status also requires the finale gate. Graph, node and edge attributes can carry optional `extensions`. Each extension is a JSON value under a lowercase namespace such as `research.timeline`. Use finite numbers and ordinary JSON objects. The reserved `__proto__` key is rejected at every depth.

A **node** has `key` and `attributes`. All node attributes require `kind`, `displayName`, nonblank `notes` and `identity`. Each identity has a unique alphanumeric `shortcode`, an uppercase source category, its own `displayName`, one or more distinct `aliases`, and `notes`. Its optional `evageeksSlug` is a relative article path under [EvaGeeks](https://wiki.evageeks.org/). Names, display labels and identity spellings can differ. Shortcodes and aliases resolve case-insensitively to one identity. Case variants in the same identity are valid. Identity display names are unique ignoring case.

An **edge** has `key`, `source`, `target` and `attributes`. Both endpoint IDs must exist. Set `undirected: true` for ↔ and store the smaller key first. Omit the flag or use `false` for →. Edge attributes require `kind` and nonblank `notes`, except the inherited `eva_peer` records allow an empty string. The optional `shortcodes` tuple must match both endpoint identities in stored order. It records source terminology and never resolves the actual relationship.

### Reveal thresholds

Nodes and edges may supply `revealedAt` and `revealedAtSource` together. A source is a nonblank citation or explanation, sometimes a reference to an inherited threshold. An episode gate has the form `{"kind":"ep","episode":17}` with an integer 1–26. The finale gate `{"kind":"eoe"}` opens with the film or TV episode 25 onward by the original convention. Ungated entities are open from the start.

- An edge inherits **both** endpoint restrictions. An explicit edge threshold cannot precede either endpoint in source order (episodes 1–26, then finale). `identity_reveal` and `eliminated` always require a sourced threshold.
- Only characters carry `tags`. A tag requires a unique `id` within the character and inherits the character gate. A `child` tag can add its own `revealedAt`, as Toji's does at episode 17. Every `dies-by-end-of-series` instance requires the finale gate. Tag instances have no separate citation field.
- These fields describe reveal timing. The source prose can mention later events and the CLI returns complete records.

## Registry

Read a comma-separated group as alternatives. Each line in a cell is one allowed source and target combination. For a full JSON Schema, run `npm run -s graph -- schema <kind> --json`. Use `header` for metadata and `graph` for the complete export. The integrity rules below also apply.

<!-- registry:start -->
### Node kinds

| Kind | Meaning | Additional fields (optional marked with ?) |
| --- | --- | --- |
| `angel` | A numbered Angel in the TV and film sequence, including humanity. | name, number, introducedEpisode |
| `audience` | The viewer as part of Lilim, revealed at the finale. | revealedAt, revealedAtSource, name |
| `character` | An individual member of the cast, including Pen Pen. | role, surname?, tags? |
| `concept` | A theme, phenomenon, artifact or project treated as an idea in the source. | name |
| `eva` | A numbered Evangelion unit or the Mass Production series. | name, number |
| `event` | A named historical event or operation. | name |
| `family` | A lineage shared by at least two cast members. | name |
| `location` | A physical place, installation or subspace. | name |
| `magi` | One of the three Magi supercomputers, carrying a personality aspect. | name, personality |
| `organization` | A government, agency, committee or other organized body. | name |

### Edge kinds

| Kind | Meaning | Permitted pairs |
| --- | --- | --- |
| `activity_at` | An action or duty at a site, distinct from physical containment. | character, eva, organization → location |
| `afflicts` | A psychological condition or dilemma weighing on a character. | concept → character |
| `angel_encounter` | A character encounters, handles, defeats or identifies an Angel. | character → angel |
| `angel_lore` | An Angel and its origin, substance or associated prophecy, in narrative order. | angel → concept<br>concept → angel |
| `angel_sequence` | An Angel immediately precedes the next numbered Angel. | angel → angel |
| `attacked` | An Angel assaults a site, unit or character. | angel → location, eva, character |
| `caused` | A trigger or contributing circumstance leads to an event or effect. | angel, character, concept, eva, event, location, organization → event, concept |
| `concept_link` | A thematic or mechanical connection between concepts. | concept → concept |
| `eliminated` | An Eva receives credit for defeating an Angel, possibly jointly. | eva → angel |
| `equipment_link` | Equipment, a control mechanism or a power source and its role or user. | concept → angel, character, concept, eva, location<br>eva → concept<br>character → eva |
| `eva_peer` | Two individual Eva units belong to the same roster, excluding Mass Production. | eva ↔ eva |
| `event_context` | An event and a participant, site, object, survivor or instigator. | event → character, concept, eva, location<br>character, organization → event |
| `governs` | A Magi computer takes part in governing an institution or city. | magi → location, organization |
| `identity_reveal` | A revealed identity, origin, host, soul or personality connection. | angel, audience → angel<br>character → angel, character, eva<br>eva → angel, character<br>magi → character |
| `institutional_link` | Institutional control, succession, branch affiliation, selection or intervention. | organization → character, organization<br>location → organization |
| `located_in` | Physical location or containment, from occupant to containing place. | angel, concept, eva, location, organization → location |
| `magi_link` | A reciprocal connection in the three-part Magi system. | magi ↔ magi |
| `manifests` | A phenomenon and an entity that projects it. | concept → angel, character, eva |
| `member_of_family` | A character belongs to a family. | character → family |
| `member_of_org` | A character or Eva belongs to or serves an organization. | character, eva → organization |
| `motif` | A signature object, habit or recurring state and its associated character or unit. | character, eva → concept<br>concept → character |
| `operates` | A character directly operates a Magi computer or commandeers an Eva. | character → magi, eva |
| `pilots` | A character is an assigned pilot of an Eva. | character → eva |
| `relationship` | An interpersonal bond or action in the author's narrative direction. | character → character |
| `scenario` | A person or institution and a plan, prophecy, objective or means of coordination. | character, organization → concept |
<!-- registry:end -->

## Constraints across records

- **Identity categories** are fixed per node kind. Characters, standalone surnames and families share `CHARACTERS`. Audience and concepts share `CONCEPTS`. A character's optional `surname` is a second identity record for a spelling without a family node. A family needs at least two distinct incoming memberships.
- **Angels** have unique consecutive integer numbers starting at 1, up to 18. The original dataset contains all 18. Every adjacent pair must have one forward `angel_sequence` edge, with none out of the last Angel. `introducedEpisode` is free text to preserve backstory and film labels. The single viewer, when present, is finale-gated and has an identity reveal to Angel 18.
- **Eva** designations are unique nonnegative integers. Number 99 stands for the Mass Production series and cannot be an `eva_peer`. The transferred peer set connects every pair of units 00–04. Co-victories have one `eliminated` edge per credited unit. An assigned Child needs a `pilots` edge, except Kaworu. His temporary control is an `operates` edge.
- **Magi** personalities are individually unique and restricted to Woman, Scientist and Mother. Each computer has two distinct mutual links, forming the triad.
- **Containment** is acyclic among locations. Multiple places, affiliations, attackers or contributors can be meaningful. Cycles across the rest of the graph are allowed, including an Angel attacking a unit that defeats it.
- **Multiplicity** allows different kinds between the same two nodes. Keep one fact of a kind per pair, even in reverse narrative order. Causal and containment facts use ordered pairs. Repeated `attacked` facts for one pair require distinct explicit `incident` values on every record, using episode or finale objects. The incident is when the attack happened, independent of when it is revealed.
- **Self-references** are supported by the engine. All current kinds describe distinct endpoints. A future rule must explicitly opt into loops and specify their meaning.

The source uses `concept` for Third Impact and for some tangible things such as the Lance. The labels `identity_reveal` and `caused` span several interpretations. Read the note before inferring literal identity or exclusive causation. See [migration notes](migration.md) for examples.
