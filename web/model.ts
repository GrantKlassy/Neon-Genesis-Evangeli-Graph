import { MultiGraph } from "graphology";
import { create } from "zustand";
import type { CanonGraph, GraphDocument, NodeKind } from "../src/graph/types.ts";
import { normalizeName } from "../src/domain/names.ts";

export const colors = {
  character: "#ae88ff", eva: "#a4e665", angel: "#ff656b", organization: "#ffbe58",
  location: "#55d9cb", concept: "#6baaff", family: "#ff9470", magi: "#ee86cf",
} satisfies Record<NodeKind, string>;

export const kinds = Object.keys(colors) as NodeKind[];
export function title(value: string) {
  return value === "eva" ? "Eva" : value[0]!.toUpperCase() + value.slice(1).replaceAll("_", " ");
}

type Positions = Record<string, [number, number, number]>;
export function makeModel(data: GraphDocument, positions: Positions) {
  const graph: CanonGraph = new MultiGraph(data.options);
  graph.import(data);
  const nodes = graph.mapNodes((key, node) => {
    const terms = [node.displayName, key, ...node.aliases ?? []];
    if (node.kind === "character") terms.push(node.role);
    return { key, ...node, terms: terms.map(normalizeName), color: colors[node.kind],
      degree: graph.degree(key), coords: positions[key]! };
  }).sort((a, b) => b.degree - a.degree);
  const byId = new Map(nodes.map(node => [node.key, node]));
  return { graph, nodes, byId };
}
export type Model = ReturnType<typeof makeModel>;
export type Item = Model["nodes"][number];

export function findNodes(nodes: Item[], query: string) {
  const term = normalizeName(query);
  return nodes.filter(n => n.terms.some(t => t.includes(term)))
    .sort((a, b) => Number(b.terms.includes(term)) - Number(a.terms.includes(term)));
}

interface Selection {
  selected: string | null;
  hover: string | null;
  kind: NodeKind | null;
  select: (key: string | null) => void;
  highlight: (key: string | null) => void;
  filter: (kind: NodeKind | null) => void;
}

export const useGraph = create<Selection>(set => ({
  selected: null, hover: null, kind: null,
  select: selected => set({ selected, hover: null, kind: null }),
  highlight: hover => set({ hover }),
  filter: kind => set({ kind, hover: null, selected: null }),
}));
