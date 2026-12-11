import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findRoute, compareRoutes, validateGraph } from '../src/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const graph = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'graph.json'), 'utf8')
);

test('Graph integrity: all edges reference valid nodes and rooms link to valid doorway nodes', () => {
  const report = validateGraph(graph);
  assert.equal(report.valid, true, `Graph errors: ${report.errors.join('; ')}`);
});

test('N001 -> G102 returns a connected path ending at G102 doorway node D_G102', () => {
  const routeA = findRoute(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    strategy: 'shortest'
  });

  assert.equal(routeA.found, true);
  assert.equal(routeA.waypoints[0], 'N001');
  assert.equal(routeA.waypoints.at(-1), 'D_G102');

  for (let i = 0; i < routeA.segments.length; i++) {
    assert.equal(routeA.segments[i].from, routeA.waypoints[i]);
    assert.equal(routeA.segments[i].to, routeA.waypoints[i + 1]);
  }
});

test('Route A total distance equals the exact sum of its segment distances', () => {
  const routeA = findRoute(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    strategy: 'shortest'
  });

  const sumSegments = Number(
    routeA.segments.reduce((acc, seg) => acc + seg.distance_m, 0).toFixed(2)
  );
  assert.equal(routeA.totalDistance_m, sumSegments);
});

test('Route B risk score matches graph values and achieves lower modeled risk than Route A for N001 -> G102', () => {
  const { routeA, routeB } = compareRoutes(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    alpha: 0.15,
    beta: 0.85
  });

  assert.equal(routeA.found, true);
  assert.equal(routeB.found, true);
  assert.notDeepEqual(routeA.waypoints, routeB.waypoints, 'Route B should offer a distinct lower-risk corridor path');
  assert.equal(routeB.waypoints.at(-1), 'D_G102');

  const expectedExposure = Number(
    routeB.segments.reduce((acc, s) => acc + s.infection_risk * (s.distance_m / 10), 0).toFixed(3)
  );
  assert.equal(routeB.totalRiskExposure, expectedExposure);
  assert.ok(
    routeB.totalRiskExposure < routeA.totalRiskExposure,
    `Expected Route B exposure (${routeB.totalRiskExposure}) < Route A (${routeA.totalRiskExposure})`
  );
  assert.ok(
    routeB.averageRisk < routeA.averageRisk,
    `Expected Route B avgRisk (${routeB.averageRisk}) < Route A (${routeA.averageRisk})`
  );
});

test('No restricted, staff-only, isolation, or dirty-utility edges appear in any patient-role route', () => {
  const edgeById = new Map(graph.edges.map(e => [e.id, e]));
  const publicRooms = graph.rooms.filter(r => r.access_type === 'public' && r.mapping_status === 'confirmed');

  for (const room of publicRooms) {
    const res = findRoute(graph, {
      startNodeId: 'N001',
      roomId: room.id,
      role: 'patient',
      strategy: 'shortest'
    });
    assert.equal(res.found, true, `Public room ${room.id} should be reachable from N001`);
    assert.equal(res.restrictedViolations, 0);
    for (const seg of res.segments) {
      const edge = edgeById.get(seg.edgeId);
      assert.equal(edge.public_access, true, `Edge ${edge.id} must be public_access`);
      assert.equal(edge.restricted, false, `Edge ${edge.id} must not be restricted`);
      assert.equal(edge.isolation_zone, false, `Edge ${edge.id} must not be isolation_zone`);
      assert.equal(edge.dirty_utility_zone, false, `Edge ${edge.id} must not be dirty_utility_zone`);
      assert.equal(edge.emergency_only, false, `Edge ${edge.id} must not be emergency_only`);
    }
  }
});

test('Patient role cannot route into restricted staff-only, isolation, or dirty-utility destinations', () => {
  for (const restrictedId of ['STAFF_ONLY', 'S104', 'S106', 'P103']) {
    const res = findRoute(graph, {
      startNodeId: 'N001',
      roomId: restrictedId,
      role: 'patient',
      strategy: 'shortest'
    });
    assert.equal(res.found, false, `Patient role must not access ${restrictedId}`);
    assert.match(res.message, /no valid/i);
  }
});

test('Blocking a corridor forces a valid reroute or returns "no valid route" when cut off', () => {
  const baseline = findRoute(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    strategy: 'shortest'
  });
  const opdCorridorEdge = baseline.segments.find(s => s.from === 'N002' || s.to === 'N003')?.edgeId;
  assert.ok(opdCorridorEdge, 'Expected OPD corridor edge in baseline shortest route');

  const rerouted = findRoute(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    strategy: 'shortest',
    blockedEdgeIds: [opdCorridorEdge]
  });
  assert.equal(rerouted.found, true, 'Should reroute via East/Central loop when West OPD corridor is blocked');
  assert.ok(!rerouted.segments.some(s => s.edgeId === opdCorridorEdge));

  // Block G102's own doorway stub -> no valid route exists
  const doorwayEdge = graph.edges.find(e => e.to === 'D_G102' || e.from === 'D_G102').id;
  const blockedAll = findRoute(graph, {
    startNodeId: 'N001',
    roomId: 'G102',
    role: 'patient',
    strategy: 'shortest',
    blockedEdgeIds: [doorwayEdge]
  });
  assert.equal(blockedAll.found, false);
  assert.match(blockedAll.message, /no valid/i);
});

test('Every confirmed doctor consultation room (G101-G108) is reachable from N001', () => {
  for (const id of ['G101', 'G102', 'G103', 'G104', 'G105', 'G106', 'G107', 'G108']) {
    const res = findRoute(graph, {
      startNodeId: 'N001',
      roomId: id,
      role: 'patient',
      strategy: 'shortest'
    });
    assert.equal(res.found, true, `${id} should be reachable from N001`);
    assert.equal(res.waypoints.at(-1), `D_${id}`);
  }
});

test('Emergency mode routes from Emergency Entrance to E101 Triage and E103 Resuscitation', () => {
  const toTriage = findRoute(graph, {
    startNodeId: 'ENT_EMERG',
    roomId: 'E101',
    role: 'emergency',
    strategy: 'shortest'
  });
  assert.equal(toTriage.found, true);
  assert.equal(toTriage.waypoints[0], 'ENT_EMERG');
  assert.equal(toTriage.waypoints.at(-1), 'D_E101');

  const toResus = findRoute(graph, {
    startNodeId: 'ENT_EMERG',
    roomId: 'E103',
    role: 'emergency',
    strategy: 'shortest'
  });
  assert.equal(toResus.found, true);
  assert.equal(toResus.waypoints.at(-1), 'D_E103');
});
