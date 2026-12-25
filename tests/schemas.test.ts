import { readdirSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import { edgeRecord, graphHeader, nodeRecord, serializedGraph } from "../schemas/graph.ts";
import { listTypes, schemaFor } from "../schemas/reference.ts";
import { edgeDefinitions, nodeSchemas } from "../schemas/registry.ts";
import { extensions } from "../schemas/shared/values.ts";
import { buildGraph, type EdgeAttributes, type NodeAttributes } from "../src/graph/index.ts";
import { full, sample } from "./fixtures.ts";

const document = full();

describe("registered schemas", () => {
  it("registers every kind module under its filename and reserves the document schema names", () => {
    const registry = listTypes();
    for (const group of ["nodes", "edges"] as const) {
      const files = readdirSync(`schemas/${group}`).filter((file) => file.endsWith(".ts") && file !== "index.ts");
      const names = registry[group].map(({ kind }) => kind);
      expect(names).not.toContain("graph");
      expect(names).not.toContain("header");
      expect(names.map((kind) => `${kind}.ts`).sort()).toEqual(files.sort());
    }
  });

  for (const schema of nodeSchemas) {
    const kind = schema.shape.kind.value;
    it(`accepts a ${kind} node, rejects extra fields and publishes its reference`, () => {
      const node = document.nodes.find((n) => n.attributes.kind === kind)!;
      expect(schema.parse(node.attributes)).toEqual(node.attributes);
      expect(schema.safeParse({ ...node.attributes, unexpected: 1 }).success).toBe(false);
      expect(schema.safeParse({ ...node.attributes, aliases: [] }).success).toBe(false);
      expect(schemaFor(kind)).toMatchObject({ type: "object", required: ["key", "attributes"], additionalProperties: false });
    });
  }
  for (const { schema, endpoints } of edgeDefinitions) {
    const kind = schema.shape.kind.value;
    it(`accepts a ${kind} edge, rejects unknown fields and publishes endpoint rules`, () => {
      const edge = document.edges.find((e) => e.attributes.kind === kind)!;
      expect(schema.parse(edge.attributes)).toEqual(edge.attributes);
      expect(schema.safeParse({ ...edge.attributes, extra: 1 }).success).toBe(false);
      expect(schema.safeParse({ ...edge.attributes, notes: "prose" }).success).toBe(false);
      expect(schemaFor(kind)).toMatchObject({ "x-endpoints": endpoints, additionalProperties: false });
    });
  }

  it("exposes unique names, descriptions and an exportable schema for each registered kind", () => {
    const { nodes, edges } = listTypes();
    const kinds = [...nodes, ...edges].map((type) => type.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect([...nodes, ...edges].every(({ description }) => Boolean(description))).toBe(true);
    expect(schemaFor("header")).toMatchObject({ required: ["options", "attributes"] });
    expect(schemaFor("graph")).toMatchObject({ required: ["options", "attributes", "nodes", "edges"] });
    expect(() => schemaFor("typo")).toThrow("Unknown kind");
  });

  it("documents article links, alias uniqueness, direction and multiplicity", () => {
    expect(schemaFor("character")).toMatchObject({
      properties: {
        attributes: {
          required: expect.arrayContaining(["evageeks", "appearances", "milestones"]),
          properties: { aliases: { uniqueItems: true }, appearances: { uniqueItems: true, minItems: 1 } },
        },
      },
    });
    expect(schemaFor("peer")).toMatchObject({
      properties: { undirected: { const: true } },
      required: expect.arrayContaining(["undirected"]),
      "x-uniqueBy": "pair",
    });
    expect(schemaFor("located_in")).toMatchObject({ "x-uniqueBy": "orderedPair" });
    expect(schemaFor("attacked")).toMatchObject({ "x-uniqueBy": "incident", "x-allowSelfLoops": false });
  });

  it("infers discriminated types without widening or accepting unknown kinds", () => {
    expectTypeOf<Extract<NodeAttributes, { kind: "character" }>["role"]>().toBeString();
    expectTypeOf<Extract<EdgeAttributes, { kind: "attacked" }>["incident"]>().not.toBeAny();
    expectTypeOf<string>().not.toExtend<NodeAttributes["kind"]>();
    expectTypeOf<string>().not.toExtend<EdgeAttributes["kind"]>();
    const input = sample();
    for (const kind of ["unexpected", "", null, undefined, 1]) {
      expect(nodeRecord.safeParse({ key: "char_test", attributes: { ...input.nodes[0]!.attributes, kind } }).success).toBe(false);
      expect(edgeRecord.safeParse({ ...input.edges[0], attributes: { ...input.edges[0]!.attributes, kind } }).success).toBe(false);
    }
  });
});

describe("strict v4 contracts", () => {
  it.each([1, 2, 3, 5, "4", null, undefined])("rejects schema version %s", (schemaVersion) => {
    const { attributes, options } = sample();
    expect(graphHeader.safeParse({ options, attributes: { ...attributes, schemaVersion } }).success).toBe(false);
  });

  it("rejects extra graph fields, invalid options, missing sources and empty graphs", () => {
    const input = sample();
    const fails = (changes: object) => expect(serializedGraph.safeParse({ ...input, ...changes }).success).toBe(false);
    fails({ color: "pink" });
    fails({ options: { ...input.options, type: "directed" } });
    fails({ options: { ...input.options, multi: false } });
    fails({ attributes: { ...input.attributes, source: "  " } });
    fails({ nodes: [] });
    fails({ edges: {} });
    fails({ attributes: { ...input.attributes, tagDefinitions: {} } });
    const retired = { id: "dies-by-end-of-series", displayName: "Legacy", canonicalGate: { kind: "eoe" } };
    const tagDefinitions = { ...input.attributes.tagDefinitions, [retired.id]: retired };
    fails({ attributes: { ...input.attributes, tagDefinitions } });
  });

  it.each(["", "One", "node__", "char/abc", "no spaces", "_node", "char-shinji", 1])("rejects invalid node key %s", (key) => {
    expect(nodeRecord.safeParse({ ...sample().nodes[0], key }).success).toBe(false);
  });

  it("requires explicit edge keys and rejects legacy edge fields", () => {
    const edge = sample().edges[0]!;
    for (const key of [undefined, "", 1, "Edge Bad", "almost!"]) {
      expect(edgeRecord.safeParse({ ...edge, key }).success).toBe(false);
    }
    for (const change of [{ shortcodes: ["shinji", "unit01"] }, { notes: "" }, { revealedAtSource: "Evidence" }]) {
      expect(edgeRecord.safeParse({ ...edge, attributes: { ...edge.attributes, ...change } }).success).toBe(false);
    }
    expect(edgeRecord.safeParse({ ...edge, undirected: "false" }).success).toBe(false);
  });

  it("rejects old node fields and requires a direct EvaGeeks link", () => {
    const node = sample().nodes[0]!;
    for (const change of [
      { identity: {} }, { notes: "prose" }, { name: "Shinji" }, { surname: {} },
      { aliases: [1] }, { aliases: ["A", "A"] }, { evageeks: undefined }, { revealedAtSource: "Evidence" },
    ]) {
      expect(nodeRecord.safeParse({ ...node, attributes: { ...node.attributes, ...change } }).success).toBe(false);
    }
  });

  it.each(["", "https://example.org/Wiki", "https://wiki.evageeks.org/", "https://wiki.evageeks.org/Adam --- notes",
    "https://wiki.evageeks.org/..", "https://wiki.evageeks.org.evil.test/Adam",
  ])("rejects invalid node and edge references: %s", (evageeks) => {
    const { nodes, edges } = sample();
    const node = nodes[0]!;
    const edge = edges[0]!;
    expect(nodeRecord.safeParse({ ...node, attributes: { ...node.attributes, evageeks } }).success).toBe(false);
    expect(edgeRecord.safeParse({ ...edge, attributes: { ...edge.attributes, evageeks } }).success).toBe(false);
  });

  it.each(["eliminated", "identity_reveal"])("requires timing and a link for %s", (kind) => {
    const edge = document.edges.find((entry) => entry.attributes.kind === kind)!;
    for (const field of ["revealedAt", "evageeks"]) {
      expect(edgeRecord.safeParse({ ...edge, attributes: { ...edge.attributes, [field]: undefined } }).success).toBe(false);
    }
  });

  it("validates episode bounds without requiring a prose source", () => {
    const input = sample();
    for (const entity of [input.nodes[0]!, input.edges[0]!]) {
      for (const episode of [-1, 0, 1.1, 27]) {
        entity.attributes.revealedAt = { kind: "ep", episode };
        expect(() => buildGraph(input)).toThrow("episode");
      }
      entity.attributes.revealedAt = { kind: "ep", episode: 26 };
      expect(() => buildGraph(input)).not.toThrow();
      delete entity.attributes.revealedAt;
    }
  });

  it("requires a nonempty sequence of distinct TV appearances in episode order", () => {
    const node = sample().nodes[0]!;
    for (const appearances of [undefined, [], [0], [1.5], [27], [1, 1], [5, 3], ["25′"]]) {
      expect(nodeRecord.safeParse({ ...node, attributes: { ...node.attributes, appearances } }).success).toBe(false);
    }
  });

  it("keeps the two film episodes distinct from the TV ending and after it in the timeline", () => {
    const node = sample().nodes[0]!;
    const event = (episode: number | string) => ({ episode, label: "Appearance" });
    const valid = (milestones: unknown) => nodeRecord.safeParse({ ...node, attributes: { ...node.attributes, milestones } }).success;
    expect(valid([])).toBe(true);
    expect(valid([26, "25′", "26′"].map(event))).toBe(true);
    for (const milestones of [
      undefined, [event(27)], [event("24′")], [event("25")], [event(3), event(2)],
      [event("26′"), event("25′")], [event("25′"), event(26)],
      [{ episode: 1, label: " " }], [{ ...event(2), unknown: true }],
    ]) {
      expect(valid(milestones)).toBe(false);
    }
  });

  it("allows only the Child tag, once per character", () => {
    const node = sample().nodes[0]!;
    for (const tags of [
      [{ id: "child" }, { id: "child", revealedAt: { kind: "ep", episode: 7 } }],
      [{ id: "dies-by-end-of-series", revealedAt: { kind: "eoe" } }],
      [{ id: "unknown" }],
    ]) {
      expect(nodeRecord.safeParse({ ...node, attributes: { ...node.attributes, tags } }).success).toBe(false);
    }
  });

  it("rejects non-JSON extensions, cyclic metadata, unsafe names and invalid namespaces", () => {
    const cycle: Record<string, unknown> = {};
    cycle["self"] = cycle;
    for (const value of [
      { research: 1n }, { research: NaN }, { research: new Date() }, { research: [undefined] }, { "bad namespace": {} },
      JSON.parse('{"research":[{"__proto__":42}]}'), { research: cycle },
    ]) {
      expect(extensions.safeParse(value).success).toBe(false);
    }
  });
});
