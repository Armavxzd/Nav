import { isEmergencyText } from './chatlogic.js';
/** Floating help chat. Shown only when the server reports a Groq key is configured. */
export async function initChat({ rooms, onRoute, onEmergency }) {
  let enabled = false;
  try { enabled = (await (await fetch('/api/chat/status')).json()).enabled === true; } catch { /* static host: no chat */ }
  if (!enabled) return;
  const names = new Map(rooms.map(r => [r.id, r.name]));
  const box = document.createElement('div'); box.className = 'chat';
  box.innerHTML = `<button class="chat-fab" type="button" aria-expanded="false" aria-controls="chatPanel">Ask for help</button>
  <section class="chat-panel" id="chatPanel" role="dialog" aria-label="Help chat" hidden>
    <header><b>Ask the hospital guide</b><button class="chat-x" type="button" aria-label="Close chat">&times;</button></header>
    <div class="chat-log" aria-live="polite"></div>
    <div class="chips chat-chips"></div>
    <form class="chat-form"><input maxlength="300" autocomplete="off" aria-label="Your question" placeholder="Where is the X-ray room?"><button class="btn" type="submit">Send</button></form>
    <p class="note">Guidance only, not medical advice. Your question is sent to an AI service, so please do not type your name or phone number.</p>
  </section>`;
  document.body.appendChild(box);
  const $q = (s) => box.querySelector(s), fab = $q('.chat-fab'), panel = $q('.chat-panel'), log = $q('.chat-log'), input = $q('input');
  const history = []; let busy = false;
  const toggle = (open) => { panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); if (open) input.focus(); };
  fab.onclick = () => toggle(panel.hidden); $q('.chat-x').onclick = () => { toggle(false); fab.focus(); };
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });

  function show(el, text, { roomId, emergency } = {}) {
    el.textContent = text;
    if (emergency) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn red'; b.textContent = 'Take me to Emergency now';
      b.onclick = () => { toggle(false); onEmergency(); }; el.append(document.createElement('br'), b); }
    else if (roomId && names.has(roomId)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = `Guide me to ${names.get(roomId)}`;
      b.onclick = () => { toggle(false); onRoute(roomId); }; el.append(document.createElement('br'), b); }
    log.scrollTop = log.scrollHeight;
  }
  function add(role, text, opts) { const el = document.createElement('div'); el.className = `msg ${role}`; log.appendChild(el); show(el, text, opts); return el; }
  add('bot', 'Hello. Ask me where a department, test or doctor is, or which department to visit.');

  async function ask(msg) {
    if (busy || !msg.trim()) return; busy = true; add('user', msg);
    if (isEmergencyText(msg)) { add('bot', 'This may be an emergency. I can guide you to the Emergency Department right now.', { emergency: true }); busy = false; return; }
    const wait = add('bot', 'Thinking…');
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: msg, history }) });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json(); show(wait, d.reply, d);
      history.push({ role: 'user', content: msg }, { role: 'assistant', content: d.reply }); history.splice(0, Math.max(0, history.length - 6));
    } catch { show(wait, r429(), {}); }
    busy = false;
  }
  const r429 = () => 'Chat is unavailable right now. Please pick a department from the list or ask the Information Desk.';
  $q('form').onsubmit = (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); };
  ['Where is the X-ray room?', 'I have a fever, where do I go?', 'Where is the pharmacy?'].forEach(t => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.onclick = () => ask(t); $q('.chat-chips').appendChild(b); });
}
