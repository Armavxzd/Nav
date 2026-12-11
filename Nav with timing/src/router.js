/**
 * Smart Hospital Graph Router
 * Implements Dijkstra-based shortest-distance and infection-aware routing
 * over a validated corridor-and-doorway hospital graph.
 */

/**
 * Validate structural integrity of a hospital navigation graph.
 * @param {object} graph
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateGraph(graph) {
  const errors = [];
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return { valid: false, errors: ['Graph must include nodes and edges arrays.'] };
  }
  const nodeIds = new Set(graph.nodes.map(n => n.id));

  for (const edge of graph.edges) {
    if (!nodeIds.has(edge.from)) errors.push(`Edge ${edge.id} references missing from-node "${edge.from}"`);
    if (!nodeIds.has(edge.to)) errors.push(`Edge ${edge.id} references missing to-node "${edge.to}"`);
    if (typeof edge.distance_m !== 'number' || edge.distance_m <= 0) {
      errors.push(`Edge ${edge.id} has invalid distance_m (${edge.distance_m})`);
    }
    if (typeof edge.infection_risk !== 'number' || edge.infection_risk < 0 || edge.infection_risk > 1) {
      errors.push(`Edge ${edge.id} has invalid infection_risk (${edge.infection_risk})`);
    }
  }

  for (const room of graph.rooms || []) {
    if (room.mapping_status === 'confirmed' && !nodeIds.has(room.destination_node)) {
      errors.push(`Confirmed room ${room.id} references missing doorway node "${room.destination_node}"`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Determine whether a graph edge is permitted for the given user role and constraints.
 * @param {object} edge
 * @param {object} opts
 * @returns {boolean}
 */
export function isEdgeAllowed(edge, { role = 'patient', blockedSet = new Set(), requireAccessible = false } = {}) {
  if (blockedSet.has(edge.id)) return false;
  if (requireAccessible && !edge.accessible) return false;

  if (role === 'patient') {
    return (
      edge.public_access === true &&
      !edge.restricted &&
      !edge.emergency_only &&
      !edge.isolation_zone &&
      !edge.dirty_utility_zone
    );
  }

  if (role === 'emergency') {
    return (
      !edge.restricted &&
      !edge.isolation_zone &&
      !edge.dirty_utility_zone &&
      (edge.public_access === true || edge.emergency_only === true)
    );
  }

  if (role === 'staff') {
    return true;
  }

  return false;
}

/**
 * Compute edge traversal cost under the chosen routing strategy.
 */
function computeEdgeCost(edge, { strategy, alpha, beta, maxDist, riskOverrides }) {
  const effectiveRisk = riskOverrides[edge.id] ?? edge.infection_risk ?? 0;
  if (strategy === 'shortest') {
    // Tiny tie-breaker on risk so equal-length paths prefer lower modeled risk
    return edge.distance_m + effectiveRisk * 1e-4;
  }

  // Strategy B: Cost = alpha * normalized_distance + beta * distance-weighted infection risk
  const normalizedDist = edge.distance_m / maxDist;
  const riskExposure = effectiveRisk * (edge.distance_m / 10);
  return alpha * normalizedDist + beta * riskExposure + edge.distance_m * 1e-5;
}

/**
 * Find an optimal permitted route between startNodeId and destinationNodeId (or roomId).
 * @param {object} graph
 * @param {object} options
 */
export function findRoute(graph, options = {}) {
  const {
    startNodeId = 'N001',
    destinationNodeId: rawDestId = null,
    roomId = null,
    role = 'patient',
    strategy = 'shortest',
    alpha = 0.15,
    beta = 0.85,
    blockedEdgeIds = [],
    riskOverrides = {},
    requireAccessible = false
  } = options;

  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  let destinationNodeId = rawDestId;
  let targetRoom = null;

  if (roomId) {
    targetRoom = (graph.rooms || []).find(r => r.id === roomId) || null;
    if (!targetRoom) {
      return emptyResult(strategy, role, startNodeId, null, `Room "${roomId}" not found in graph.`);
    }
    destinationNodeId = targetRoom.destination_node;
  }

  if (!nodeMap.has(startNodeId) || !nodeMap.has(destinationNodeId)) {
    return emptyResult(
      strategy,
      role,
      startNodeId,
      destinationNodeId,
      'Invalid start or destination node.'
    );
  }

  if (startNodeId === destinationNodeId) {
    return {
      found: true,
      strategy,
      role,
      startNodeId,
      destinationNodeId,
      room: targetRoom,
      waypoints: [startNodeId],
      segments: [],
      totalDistance_m: 0,
      totalRiskExposure: 0,
      averageRisk: 0,
      maxSegmentRisk: 0,
      accessibilityStatus: 'illustrative_only_unverified',
      restrictedViolations: 0,
      message: 'Start and destination are the same node.'
    };
  }

  const blockedSet = new Set(blockedEdgeIds);
  const maxDist = Math.max(...graph.edges.map(e => e.distance_m), 1);

  // Build adjacency list over permitted undirected edges
  const adj = new Map();
  for (const node of graph.nodes) adj.set(node.id, []);

  for (const edge of graph.edges) {
    if (!isEdgeAllowed(edge, { role, blockedSet, requireAccessible })) continue;
    const cost = computeEdgeCost(edge, { strategy, alpha, beta, maxDist, riskOverrides });
    adj.get(edge.from).push({ to: edge.to, edge, cost });
    adj.get(edge.to).push({ to: edge.from, edge, cost });
  }

  // Dijkstra's algorithm
  const distCost = new Map([[startNodeId, 0]]);
  const prev = new Map(); // nodeId -> { prevNode, edge }
  const visited = new Set();
  const queue = [{ id: startNodeId, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift();
    if (visited.has(current.id)) continue;
    visited.add(current.id);

    if (current.id === destinationNodeId) break;

    for (const neighbor of adj.get(current.id) || []) {
      if (visited.has(neighbor.to)) continue;
      const alt = current.cost + neighbor.cost;
      if (alt < (distCost.get(neighbor.to) ?? Infinity)) {
        distCost.set(neighbor.to, alt);
        prev.set(neighbor.to, { prevNode: current.id, edge: neighbor.edge });
        queue.push({ id: neighbor.to, cost: alt });
      }
    }
  }

  if (!prev.has(destinationNodeId)) {
    return emptyResult(
      strategy,
      role,
      startNodeId,
      destinationNodeId,
      `No valid permitted route exists from ${startNodeId} to ${destinationNodeId} for role "${role}" under current corridor restrictions.`
    );
  }

  // Reconstruct ordered waypoints and segments
  const waypoints = [];
  const segments = [];
  let cursor = destinationNodeId;
  while (cursor !== startNodeId) {
    waypoints.push(cursor);
    const step = prev.get(cursor);
    const effectiveRisk = riskOverrides[step.edge.id] ?? step.edge.infection_risk;
    segments.push({
      edgeId: step.edge.id,
      from: step.prevNode,
      to: cursor,
      distance_m: step.edge.distance_m,
      infection_risk: effectiveRisk,
      zone_type: step.edge.zone_type,
      accessible: step.edge.accessible,
      restricted: step.edge.restricted
    });
    cursor = step.prevNode;
  }
  waypoints.push(startNodeId);
  waypoints.reverse();
  segments.reverse();

  const totalDistance_m = Number(segments.reduce((s, seg) => s + seg.distance_m, 0).toFixed(2));
  const totalRiskExposure = Number(
    segments.reduce((s, seg) => s + seg.infection_risk * (seg.distance_m / 10), 0).toFixed(3)
  );
  const weightedSum = segments.reduce((s, seg) => s + seg.infection_risk * seg.distance_m, 0);
  const averageRisk = totalDistance_m > 0 ? Number((weightedSum / totalDistance_m).toFixed(3)) : 0;
  const maxSegmentRisk = segments.length > 0 ? Math.max(...segments.map(s => s.infection_risk)) : 0;

  return {
    found: true,
    strategy,
    role,
    startNodeId,
    destinationNodeId,
    room: targetRoom,
    waypoints,
    segments,
    totalDistance_m,
    totalRiskExposure,
    averageRisk,
    maxSegmentRisk,
    accessibilityStatus: 'illustrative_only_unverified',
    restrictedViolations: 0,
    message: null
  };
}

/**
 * Compute both Strategy A (shortest) and Strategy B (lower modeled risk) side-by-side.
 */
export function compareRoutes(graph, options = {}) {
  const routeA = findRoute(graph, { ...options, strategy: 'shortest' });
  const routeB = findRoute(graph, { ...options, strategy: 'lower_risk' });
  const samePath =
    routeA.found &&
    routeB.found &&
    routeA.waypoints.length === routeB.waypoints.length &&
    routeA.waypoints.every((id, i) => id === routeB.waypoints[i]);

  return { routeA, routeB, samePath };
}

function emptyResult(strategy, role, startNodeId, destinationNodeId, message) {
  return {
    found: false,
    strategy,
    role,
    startNodeId,
    destinationNodeId,
    waypoints: [],
    segments: [],
    totalDistance_m: 0,
    totalRiskExposure: 0,
    averageRisk: 0,
    maxSegmentRisk: 0,
    accessibilityStatus: 'unverified',
    restrictedViolations: 0,
    message
  };
}
