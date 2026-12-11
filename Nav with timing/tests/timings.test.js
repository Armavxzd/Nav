import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getStatus, fmt } from '../src/timings.js';
const data = JSON.parse(fs.readFileSync(new URL('../data/opd_timings.json', import.meta.url)));
const graph = JSON.parse(fs.readFileSync(new URL('../data/graph.json', import.meta.url)));
const ist = (iso) => new Date(`${iso}+05:30`); // 2026-12-14 is a Monday
const G102 = data.rooms.G102;

test('open, lunch break, after hours, weekend', () => {
  assert.deepEqual(getStatus(G102, ist('2026-12-14T10:00:00')), { open: true, label: 'Open now, until 1:00 PM' });
  assert.equal(getStatus(G102, ist('2026-12-14T13:30:00')).label, 'Closed now, opens today at 2:00 PM');
  assert.equal(getStatus(G102, ist('2026-12-14T17:00:00')).label, 'Closed now, opens tomorrow at 9:00 AM');
  assert.equal(getStatus(data.rooms.G103, ist('2026-12-18T17:00:00')).label, 'Closed now, opens Mon at 9:00 AM'); // Neurology: Mon/Wed/Fri only
  assert.equal(getStatus(G102, ist('2026-12-20T10:00:00')).label, 'Closed now, opens tomorrow at 9:00 AM'); // Sunday: no OPD
});
test('boundaries: opens at start minute, closes at end minute', () => {
  assert.equal(getStatus(G102, ist('2026-12-14T09:00:00')).open, true);
  assert.equal(getStatus(G102, ist('2026-12-14T13:00:00')).open, false);
});
test('24x7, unknown room, server timezone does not matter', () => {
  assert.equal(getStatus(data.rooms.E101, ist('2026-12-20T03:00:00')).label, 'Open 24 hours');
  assert.equal(getStatus(undefined), null);
  assert.equal(getStatus(G102, new Date('2026-12-14T04:30:00Z')).open, true); // 10:00 IST
  assert.equal(fmt('00:05'), '12:05 AM');
});
test('timings file is valid: real rooms, sorted valid sessions', () => {
  const ids = new Set(graph.rooms.map(r => r.id));
  for (const [id, e] of Object.entries(data.rooms)) {
    assert.ok(ids.has(id), `unknown room ${id}`); if (e.always) continue;
    assert.ok(e.days.every(d => Number.isInteger(d) && d >= 0 && d <= 6), id);
    let prev = ''; for (const [a, b] of e.sessions) { for (const t of [a, b]) assert.match(t, /^([01]\d|2[0-3]):[0-5]\d$/, id);
      assert.ok(a < b && a > prev, `${id} session order`); prev = b; }
  }
});
