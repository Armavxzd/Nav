/** Voice navigation via the browser Web Speech API. No server, no API key. */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const canSpeak = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
export const canListen = !!SR;

export function speak(text, { lang = 'en-IN', rate = 0.95, onend } = {}) {
  if (!canSpeak) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = rate;
  const v = synth.getVoices().find(x => x.lang === lang) || synth.getVoices().find(x => x.lang.startsWith(lang.slice(0, 2)));
  if (v) u.voice = v;
  if (onend) u.onend = onend;
  synth.speak(u);
}
export const stopSpeaking = () => { if (canSpeak) synth.cancel(); };

/** Map a spoken phrase to a command. Pure function, unit-testable. Order matters. */
export function matchCommand(phrase) {
  const t = String(phrase).toLowerCase();
  const has = (...w) => w.some(x => t.includes(x));
  if (has('emergency')) return 'emergency';
  if (has('arrived', "i'm here", 'i am here', 'reached')) return 'arrived';
  if (has('repeat', 'again', 'say that')) return 'repeat';
  if (has('previous', 'go back', 'back')) return 'back';
  if (has('stop', 'quiet', 'mute', 'cancel')) return 'stop';
  if (has('next', 'continue', 'go on', 'okay', 'done')) return 'next';
  return null;
}

let rec = null, wanted = false;
export function startListening(onCommand, { lang = 'en-IN', onState = () => {} } = {}) {
  if (!canListen) return false;
  wanted = true; rec = new SR(); rec.lang = lang; rec.continuous = true; rec.interimResults = false;
  rec.onresult = (e) => {
    const heard = e.results[e.results.length - 1][0].transcript.trim(); const cmd = matchCommand(heard);
    onState(cmd ? `Heard "${heard}"` : `Did not understand "${heard}"`); if (cmd) onCommand(cmd);
  };
  rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wanted = false; onState('Microphone blocked. Allow it in the browser to use voice commands.'); } };
  rec.onend = () => { if (wanted) { try { rec.start(); } catch { /* already started */ } } else onState('Voice commands off'); };
  try { rec.start(); onState('Listening: say next, repeat, back, arrived or emergency'); return true; } catch { return false; }
}
export function stopListening() { wanted = false; try { rec && rec.stop(); } catch { /* ignore */ } }
