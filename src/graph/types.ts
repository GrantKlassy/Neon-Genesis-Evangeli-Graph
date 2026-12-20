import type { MultiGraph } from "graphology";
import type { z } from "zod";
import type { edgeRecord, graphHeader, nodeRecord, serializedGraph } from "../../schemas/graph.ts";

export type GraphHeader = z.infer<typeof graphHeader>;
export type GraphDocument = z.infer<typeof serializedGraph>;
export type NodeRecord = z.infer<typeof nodeRecord>;
export type EdgeRecord = z.infer<typeof edgeRecord>;
export type NodeAttributes = NodeRecord["attributes"];
export type EdgeAttributes = EdgeRecord["attributes"];
export type GraphAttributes = GraphHeader["attributes"];
export type CanonGraph = MultiGraph<NodeAttributes, EdgeAttributes, GraphAttributes>;
export type { EdgeKind, NodeKind } from "../../schemas/registry.ts";
