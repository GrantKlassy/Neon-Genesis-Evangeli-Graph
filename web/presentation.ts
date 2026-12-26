import type { NodeAttributes, NodeKind } from "../src/graph/types.ts";

export const anchor = "char_shinji";

// The sphere and its accent (focus ring, highlighted edges and timeline).
type Palette = readonly [string, string];
export const characterPalettes: Record<string, Palette> = {
  char_shinji:     ["#3455db", "#729bff"],
  char_asuka:      ["#e32636", "#ff7964"],
  char_rei:        ["#adb5bd", "#e1e5ea"],
  char_misato:     ["#863dc4", "#ca93ff"],
  char_kaworu:     ["#d4d4d8", "#f4f4f5"],
  char_gendo:      ["#a65b18", "#ffb250"],
  char_ritsuko:    ["#d4aa36", "#ffe28a"],
  char_kaji:       ["#538953", "#aedb8a"],
  char_fuyutsuki:  ["#78849f", "#c2cae6"],
  char_maya:       ["#eb86a5", "#ffc1d0"],
  char_hyuga:      ["#448dac", "#8cdcf3"],
  char_aoba:       ["#976451", "#e1a989"],
  char_hikari:     ["#e09761", "#ffcb96"],
  char_toji:       ["#3c5977", "#94bfe7"],
  char_kensuke:    ["#9c9b48", "#dadd8d"],
  char_keel:       ["#9c2948", "#ff8394"],
  char_yui:        ["#78caba", "#b3f5e2"],
  char_kyoko:      ["#b95064", "#ff9fae"],
  char_naoko:      ["#a96199", "#e7b1d9"],
  char_pen_pen:    ["#1969a5", "#ffd166"],
};

const evaPalettes: Record<string, Palette> = {
  eva_unit00:          ["#2672cb", "#f6d45f"],
  eva_unit01:          ["#8245d9", "#a0ff48"],
  eva_unit02:          ["#d42135", "#ffac3d"],
  eva_unit03:          ["#30375c", "#ff5057"],
  eva_unit04:          ["#a9b4c6", "#f04c5b"],
  eva_mass_production: ["#e9e9ed", "#9a355a"],
};

const colors = {
  angel: "#ff656b", organization: "#ffbe58", location: "#55d9cb",
  concept: "#6baaff", family: "#ff9470", magi: "#ee86cf",
} satisfies Record<Exclude<NodeKind, "character" | "eva">, string>;

export function palette(key: string, kind: NodeKind): Palette {
  if (kind !== "character" && kind !== "eva") return [colors[kind], colors[kind]];
  const pair = kind === "eva" ? evaPalettes[key] : characterPalettes[key];
  if (!pair) throw new Error(`Missing ${kind} palette for ${key}`);
  return pair;
}

// Shared by the layout's colliders and the viewer. The movie has no weight in the TV count.
export function nodeRadius(node: NodeAttributes, degree: number) {
  return node.kind === "character"
    ? 17 + 18 * node.appearances.length / 26
    : 14 + Math.min(17, degree * 0.68);
}
