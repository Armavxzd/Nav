import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { isEmergencyText, parseModelReply, buildSystemPrompt } from '../src/chatlogic.js';

const g = JSON.parse(fs.readFileSync(new URL('../data/graph.json', import.meta.url)));
const ids = new Set(g.rooms.map(r => r.id));

test('emergency detection (English, Hindi, Marathi) without false alarms', () => {
  for (const t of ['my father has chest pain', 'she is not breathing', 'This is an EMERGENCY', 'सीने में दर्द है', 'छातीत दुखत आहे']) assert.ok(isEmergencyText(t), t);
  for (const t of ['where is the x-ray room', 'I need a skin doctor', 'pharmacy?']) assert.ok(!isEmergencyText(t), t);
});
test('parseModelReply validates room ids and survives junk', () => {
  assert.deepEqual(parseModelReply('Sure {"reply":"Go to X-ray","roomId":"D102","emergency":false}', ids), { reply: 'Go to X-ray', roomId: 'D102', emergency: false });
  assert.equal(parseModelReply('{"reply":"hi","roomId":"MADE_UP"}', ids).roomId, null);
  assert.equal(parseModelReply('```json\n{"reply":"hi","roomId":"G101","emergency":true}\n```', ids).emergency, true);
  for (const bad of ['not json', '{broken', '', null, undefined]) assert.equal(parseModelReply(bad, ids).roomId, null);
});
test('system prompt lists every room and forbids diagnosis', () => {
  const p = buildSystemPrompt(g.rooms);
  for (const r of g.rooms) assert.ok(p.includes(`${r.id}: ${r.name}`));
  assert.match(p, /Never diagnose/);
});

const boot = (env, port) => new Promise(r => { const p = spawn('node', ['server.js'], { env: { ...process.env, PORT: String(port), ...env }, stdio: 'ignore' }); setTimeout(() => r(p), 800); });
const post = (port, body) => fetch(`http://localhost:${port}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('server: chat disabled without a key', async (t) => {
  const s = await boot({ GROQ_API_KEY: '' }, 4191); t.after(() => s.kill());
  assert.equal((await (await fetch('http://localhost:4191/api/chat/status')).json()).enabled, false);
  assert.equal((await post(4191, { message: 'hi' })).status, 503);
});
test('server: proxies to Groq-compatible API, validates output, limits abuse, never leaks the key', async (t) => {
  let seen;
  const up = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => { seen = { auth: req.headers.authorization, body: JSON.parse(b) };
    const xray = JSON.stringify(seen.body.messages).includes('xray');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: 'Try this room.', roomId: xray ? 'D102' : 'NOPE', emergency: false }) } }] })); }); });
  await new Promise(r => up.listen(4192, r));
  const s = await boot({ GROQ_API_KEY: 'test-key-123', GROQ_BASE_URL: 'http://localhost:4192' }, 4193);
  t.after(() => { s.kill(); up.close(); });
  assert.equal((await (await fetch('http://localhost:4193/api/chat/status')).json()).enabled, true);
  const ok = await (await post(4193, { message: 'where is xray', history: [{ role: 'user', content: 'hello' }, { role: 'system', content: 'evil' }] })).json();
  assert.equal(ok.roomId, 'D102'); assert.equal(seen.auth, 'Bearer test-key-123');
  assert.ok(!seen.body.messages.some((m, i) => i > 0 && m.role === 'system'), 'client cannot inject system messages');
  assert.equal((await (await post(4193, { message: 'something else' })).json()).roomId, null);
  assert.equal((await (await post(4193, { message: 'my dad has chest pain' })).json()).emergency, true);
  assert.equal((await post(4193, { message: 'x'.repeat(301) })).status, 400);
  assert.equal((await post(4193, 'not json')).status, 400);
  assert.equal((await fetch('http://localhost:4193/api/chat')).status, 405);
  let last; for (let i = 0; i < 20; i++) last = (await post(4193, { message: 'hi' })).status;
  assert.equal(last, 429);
  assert.equal((await fetch('http://localhost:4193/.env')).status, 404);
});
