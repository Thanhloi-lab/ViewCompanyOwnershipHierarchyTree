/**
 * buildGraph.js
 * Converts CompanyOwnershipHierarchy JSON into React Flow nodes + edges,
 * with automatic top-down layout via dagre.
 */
import dagre from 'dagre';

const NODE_WIDTH = 300;
const NODE_HEIGHT = 300;

/**
 * Assign x/y positions to nodes using dagre's directed graph layout.
 */
function applyDagreLayout(nodes, edges) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', ranksep: 80, nodesep: 50 });

  nodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((e) => {
    g.setEdge(e.source, e.target);
  });

  dagre.layout(g);

  return nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      ...n,
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      },
    };
  });
}

/**
 * Main builder — returns { nodes, edges } ready for React Flow.
 */
export function buildGraph(data) {
  const { Ownerships, Relationships } = data;

  // Build a map of share % per edge for label display
  const shareMap = {};
  Relationships.forEach((r) => {
    shareMap[`${r.ParentUniqueId}-${r.TargetUniqueId}`] = r.SharePercentage;
  });

  // Determine which IDs are targets (have a parent)
  const targetIds = new Set(Relationships.map((r) => r.TargetUniqueId));

  // Build a map of relationship type per target node
  const relTypeMap = {};
  Relationships.forEach((r) => {
    relTypeMap[r.TargetUniqueId] = r.Type;
  });

  const rawNodes = Ownerships.map((entity) => ({
    id: entity.UniqueId,
    type: 'ownershipNode',
    data: { entity, relationType: relTypeMap[entity.UniqueId] ?? null },
    // position will be overwritten by dagre
    position: { x: 0, y: 0 },
  }));

  const rawEdges = Relationships.map((r) => ({
    id: `e${r.ParentUniqueId}-${r.TargetUniqueId}`,
    source: r.ParentUniqueId,
    target: r.TargetUniqueId,
    type: 'smoothstep',
    animated: true,
    label: `${r.SharePercentage}%`,
    labelStyle: {
      fill: '#cbd5e1',
      fontWeight: 700,
      fontSize: 11,
    },
    labelBgStyle: {
      fill: 'rgba(17,24,39,0.95)',
      stroke: 'rgba(99,102,241,0.3)',
      strokeWidth: 1,
    },
    labelBgPadding: [5, 9],
    labelBgBorderRadius: 8,
    style: {
      stroke: 'rgba(99,102,241,0.55)',
      strokeWidth: 2,
    },
    markerEnd: {
      type: 'arrowclosed',
      color: 'rgba(99,102,241,0.7)',
      width: 18,
      height: 18,
    },
  }));

  const layoutedNodes = applyDagreLayout(rawNodes, rawEdges);
  return { nodes: layoutedNodes, edges: rawEdges };
}
