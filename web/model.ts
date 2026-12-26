import { MultiGraph } from "graphology";
import { create } from "zustand";
import type { CanonGraph, GraphDocument } from "../src/graph/types.ts";
import { normalizeName } from "../src/domain/names.ts";
import { nodeRadius, palette } from "./presentation.ts";
import { shortcodes } from "./shortcodes.ts";

export function title(value: string) {
  return value === "eva" ? "Eva" : value[0]!.toUpperCase() + value.slice(1).replaceAll("_", " ");
}

type Positions = Record<string, [number, number, number]>;
export function makeModel(data: GraphDocument, positions: Positions) {
  const graph: CanonGraph = new MultiGraph(data.options);
  graph.import(data);
  const nodes = graph.mapNodes((key, node) => {
    const shortcode = shortcodes[key]!;
    const terms = [node.displayName, shortcode, key, ...node.aliases ?? []];
    if (node.kind === "character") terms.push(node.role);
    const degree = graph.degree(key);
    const [color, accent] = palette(key, node.kind);
    return { key, ...node, shortcode, terms: terms.map(normalizeName), color, accent,
      degree, radius: nodeRadius(node, degree), coords: positions[key]! };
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
  select: (key: string | null) => void;
  highlight: (key: string | null) => void;
}

export const useGraph = create<Selection>(set => ({
  selected: null, hover: null,
  select: selected => set({ selected, hover: null }),
  highlight: hover => set({ hover }),
}));
