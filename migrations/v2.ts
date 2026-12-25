import { execFileSync } from "node:child_process";
import { byKey } from "../src/graph/serialize.ts";

// Only the fields used by the release audits are typed here. Keep the complete
// JSON objects intact so verify-v1 can still check the original fingerprints.
export type Identity = { shortcode: string; aliases: string[]; evageeksSlug?: string };
type V2Node = {
  key: string;
  attributes: {
    kind: string;
    displayName: string;
    name?: string;
    identity: Identity;
    surname?: Identity;
    number?: number;
    role?: string;
    personality?: string;
    tags?: { id: string }[];
    revealedAt?: object;
  };
};
type V2Edge = {
  key: string;
  source: string;
  target: string;
  undirected?: boolean;
  attributes: { kind: string; revealedAt?: object; revealedAtSource?: string };
};

const revision = "fc970b53796d10c4a1b5ba2dbb20e13284894fbf";

export function snapshot() {
  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });
  const read = (path: string) => JSON.parse(git("show", revision + ":" + path));
  const files = git("ls-tree", "-r", "--name-only", revision, "data").trim().split("\n");
  const header: { options: object; attributes: { tagDefinitions: Record<string, { description?: string }> } } = read("data/graph.json");
  const nodes: V2Node[] = [];
  const edges: V2Edge[] = [];
  for (const file of files) {
    if (file.startsWith("data/nodes/")) nodes.push(read(file));
    if (file.startsWith("data/edges/")) edges.push(...read(file));
  }
  return { ...header, nodes: nodes.sort(byKey), edges: edges.sort(byKey) };
}

export type V2Document = ReturnType<typeof snapshot>;
