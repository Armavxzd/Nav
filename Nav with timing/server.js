// Zero-dependency server: static files + /api/chat proxy to Groq. Usage: PORT=8080 node server.js
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEmergencyText, parseModelReply, buildSystemPrompt } from './src/chatlogic.js';

const root = path.dirname(fileURLToPath(import.meta.url));
try { // tiny .env loader (hosts normally set real environment variables instead)
  for (const line of readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
} catch { /* no .env file */ }

const PORT = Number(process.env.PORT) || 3000;
const GROQ_URL = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1') + '/chat/completions';
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'; // check console.groq.com/docs/models for current ids
const graph = JSON.parse(readFileSync(path.join(root, 'data/graph.json'), 'utf8'));
const ROOM_IDS = new Set(graph.rooms.map(r => r.id));
const SYSTEM = buildSystemPrompt(graph.rooms);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PUBLIC = /^\/(index\.html|guide\.html|staff\.html|src\/[\w.-]+|data\/(graph|opd_timings)\.json|assets\/[\w.-]+)$/;
const HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'; connect-src 'self'" };

// naive in-memory rate limit: 15 chat calls/min per client, 120/min overall
const hits = new Map(); let all = [];
setInterval(() => { hits.clear(); }, 300000).unref();
function limited(ip) {
  const now = Date.now(), mine = (hits.get(ip) || []).filter(t => now - t < 60000); mine.push(now); hits.set(ip, mine);
  all = all.filter(t => now - t < 60000); all.push(now);
  return mine.length > 15 || all.length > 120;
}
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

async function chat(req, res) {
  const send = (code, obj) => { res.writeHead(code, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  const key = process.env.GROQ_API_KEY;
  if (!key) return send(503, { error: 'chat_unavailable' });
  if (limited(clientIp(req))) return send(429, { error: 'slow_down' });
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > 4096) return send(413, { error: 'too_large' }); }
  let body; try { body = JSON.parse(raw); } catch { return send(400, { error: 'bad_json' }); }
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 300) return send(400, { error: 'bad_message' });
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
    .filter(h => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string')
    .map(h => ({ role: h.role, content: h.content.slice(0, 300) }));
  try { // only the question and short chat history leave the server: never the patient's name, age or session
    const r = await fetch(GROQ_URL, { method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, temperature: 0.2, max_tokens: 220, messages: [{ role: 'system', content: SYSTEM }, ...history, { role: 'user', content: message }] }) });
    if (!r.ok) { console.error('Groq returned HTTP', r.status); return send(502, { error: 'upstream' }); }
    const out = parseModelReply((await r.json())?.choices?.[0]?.message?.content, ROOM_IDS);
    if (isEmergencyText(message)) out.emergency = true;
    return send(200, out);
  } catch (e) { console.error('Groq request failed:', e.name); return send(502, { error: 'upstream' }); }
}

http.createServer(async (req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (url === '/api/chat/status') { res.writeHead(200, { ...HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ enabled: !!process.env.GROQ_API_KEY })); }
  if (url === '/api/chat') { if (req.method === 'POST') return chat(req, res); res.writeHead(405, HEADERS); return res.end('POST only'); }
  if (url === '/') url = '/index.html';
  const file = path.join(root, url);
  if (!PUBLIC.test(url) || !file.startsWith(root + path.sep)) { res.writeHead(404, HEADERS); return res.end('Not found'); }
  try {
    const body = await readFile(file), ext = path.extname(file);
    res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' || ext === '.json' ? 'no-cache' : 'public, max-age=86400' });
    res.end(body);
  } catch { res.writeHead(404, HEADERS); res.end('Not found'); }
}).listen(PORT, () => console.log(`Smart Hospital Navigation on http://localhost:${PORT} (chatbot ${process.env.GROQ_API_KEY ? 'ON' : 'off: set GROQ_API_KEY'})`));
