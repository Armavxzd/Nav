import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findRoute } from '../src/router.js';
import { scoreRoute, vulnerabilityMultiplier, bandFor } from '../src/risk.js';
const g = JSON.parse(fs.readFileSync(new URL('../data/graph.json', import.meta.url)));
const r = (room, strategy = 'shortest') => findRoute(g, { startNodeId: 'N001', roomId: room, role: 'patient', strategy });
const seg = (risk, d) => ({ segments: [{ infection_risk: risk, distance_m: d, from: 'a', to: 'b' }] });

test('empty route scores 0 and stays in 0-100', () => {
  assert.equal(scoreRoute({ segments: [] }).score, 0);
  const s = scoreRoute(seg(1, 5000), { age: 80, mobility: 'stretcher' }).score;
  assert.ok(s >= 0 && s <= 100);
});
test('higher corridor risk or longer walk raises the score', () => {
  assert.ok(scoreRoute(seg(0.6, 20)).score > scoreRoute(seg(0.1, 20)).score);
  assert.ok(scoreRoute(seg(0.2, 80)).score > scoreRoute(seg(0.2, 10)).score);
});
test('age and slower walking raise the score', () => {
  const base = scoreRoute(seg(0.3, 30)).score;
  assert.ok(scoreRoute(seg(0.3, 30), { age: 70 }).score > base);
  assert.ok(scoreRoute(seg(0.3, 30), { mobility: 'wheelchair' }).score > base);
  assert.equal(vulnerabilityMultiplier({ age: 30, mobility: 'none' }), 1);
  assert.ok(vulnerabilityMultiplier({ age: 90, mobility: 'stretcher' }) <= 2);
});
test('bands', () => {
  assert.equal(bandFor(10).label, 'Low'); assert.equal(bandFor(25).label, 'Moderate');
  assert.equal(bandFor(50).label, 'High'); assert.equal(bandFor(100).label, 'High');
});
test('demo graph: Cardiology via OPD waiting corridor is riskier than the quieter route', () => {
  const nodes = new Map(g.nodes.map(n => [n.id, n]));
  const fast = scoreRoute(r('G102'), { nodes }), quiet = scoreRoute(r('G102', 'lower_risk'), { nodes });
  assert.ok(fast.score > quiet.score); assert.equal(fast.band.label, 'High'); assert.ok(fast.hotspot);
  assert.equal(scoreRoute(r('REC_DESK')).band.label, 'Low');
});

test('voice phrase matching', async () => {
  globalThis.window = undefined; // voice.js guards on window
  const { matchCommand } = await import('../src/voice.js');
  const cases = { 'next step please': 'next', 'say that again': 'repeat', 'go back': 'back', 'I have arrived': 'arrived',
    'this is an emergency': 'emergency', 'stop talking': 'stop', 'banana': null };
  for (const [phrase, cmd] of Object.entries(cases)) assert.equal(matchCommand(phrase), cmd, phrase);
});
