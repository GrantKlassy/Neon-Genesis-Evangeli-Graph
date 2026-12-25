import assert from "node:assert/strict";
import { normalizeName } from "../src/domain/names.ts";
import { formatIssue, serializeGraph } from "../src/graph/index.ts";
import { loadGraph } from "../src/io/load.ts";
import { snapshot, type V2Document } from "./v2.ts";
import { verifyMigration } from "./verify-v1.ts";

const wiki = "https://wiki.evageeks.org/";
const articles: Record<string, string> = {
  audience_you: "Lilim",
  char_kyoko: "Kyoko_Zeppelin_Soryu",
  concept_abandonment: "Episode_01",
  concept_depression: "Shinji_Ikari",
  concept_hedgehogs_dilemma: "Episode_04",
  concept_rejection: "Rei_Ayanami",
  concept_trauma: "Arael",
  concept_watermelons: "Ryoji_Kaji",
  concept_yebisu: "Yebisu",
  family_akagi: "Ritsuko_Akagi",
  family_ikari: "Ikari",
};

const redirects: Record<string, string> = {
  Hedgehog_Dilemma: "Episode_04",
  Japanese_Government: "Episode_15",
  "Mt._Asama": "Mount_Asama",
  "NERV-2": "Nerv_2nd_Branch",
  Operation_Yashima: "Episode_06",
};

const roles: Record<string, string> = {
  char_asuka: "Second Child",
  char_kensuke: "Classmate",
  char_kyoko: "Unit-02 contact experiment subject",
  char_naoko: "Magi designer",
  char_pen_pen: "Hot-spring penguin",
  char_rei: "First Child",
  char_shinji: "Third Child",
  char_yui: "Unit-01 researcher",
};

const edgeKinds: Record<string, string> = {
  member_of_family: "member_of", member_of_org: "member_of",
  eva_peer: "peer", magi_link: "peer",
  angel_encounter: "related_to", angel_lore: "related_to", concept_link: "related_to",
  equipment_link: "related_to", event_context: "related_to", institutional_link: "related_to",
  motif: "related_to", relationship: "related_to", scenario: "related_to",
};

function article(slug: string) {
  return wiki + (redirects[slug] ?? slug);
}

export function migrate(source: V2Document) {
  const attributes = structuredClone(source.attributes);
  for (const tag of Object.values(attributes.tagDefinitions)) delete tag.description;

  const nodes = source.nodes.map(({ key, attributes: old }) => {
    const { identity, surname, number, personality, tags, revealedAt } = old;
    const kind = ["audience", "event"].includes(old.kind) ? "concept" : old.kind;
    const displayName = old.name ?? old.displayName;
    const role = roles[key] ?? old.role;
    const terms = [...identity.aliases, identity.shortcode, ...(surname?.aliases ?? [])];
    const seen = new Set([normalizeName(displayName)]);
    if (role) seen.add(normalizeName(role));
    const aliases = terms.filter((term) => {
      const normalized = normalizeName(term);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
    const slug = identity.evageeksSlug ?? articles[key];
    assert(slug, key);
    return { key, attributes: {
      kind, displayName,
      ...(aliases.length && { aliases }),
      evageeks: article(slug),
      ...(revealedAt && { revealedAt }),
      ...(number !== undefined && { number }),
      ...(personality && { personality }),
      ...(role && { role }),
      ...(tags && { tags }),
    } };
  });

  const edges = source.edges.map(({ attributes: old, ...edge }) => {
    const { kind, revealedAt, revealedAtSource } = old;
    const slug = revealedAtSource?.startsWith(wiki) && revealedAtSource.slice(wiki.length).split(" ")[0];
    return { ...edge, attributes: {
      kind: edgeKinds[kind] ?? kind,
      ...(revealedAt && { revealedAt }),
      ...(slug && { evageeks: article(slug) }),
    } };
  });

  return { options: source.options, attributes: { ...attributes, schemaVersion: 3, title: "Neon Genesis Evangelion" }, nodes, edges };
}

if (import.meta.main) {
  const source = snapshot();
  verifyMigration(source);
  const result = loadGraph();
  if (!result.ok) throw new Error(result.errors.map(formatIssue).join("\n"));
  // V4 adds episode research. Compare every inherited field after removing
  // the retired tag from the historical side and new fields from the live side.
  const expected = migrate(source);
  expected.attributes.schemaVersion = 4;
  delete expected.attributes.tagDefinitions["dies-by-end-of-series"];
  for (const { attributes } of expected.nodes) {
    if (!attributes.tags) continue;
    attributes.tags = attributes.tags.filter(tag => tag.id !== "dies-by-end-of-series");
    if (!attributes.tags.length) delete attributes.tags;
  }
  const current = serializeGraph(result.graph);
  const nodes = current.nodes.map(node => {
    if (node.attributes.kind !== "character") return node;
    const { appearances, milestones, ...attributes } = node.attributes;
    return { key: node.key, attributes };
  });
  assert.deepEqual({ ...current, nodes }, expected);
  console.log(`Verified v1 → v2 → v3 → v4 for ${source.nodes.length} nodes and ${source.edges.length} edges.`);
}
