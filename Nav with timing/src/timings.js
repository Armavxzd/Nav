/** OPD opening hours. Pure functions, times are read in the hospital's timezone (default IST). */
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export function fmt(hhmm) { const [h, m] = hhmm.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
export function localParts(now, tz = 'Asia/Kolkata') {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const get = (t) => p.find(x => x.type === t).value;
  return { day: DAY.indexOf(get('weekday')), min: Number(get('hour')) * 60 + Number(get('minute')) };
}
/** entry = one room's timing object. Returns null when no timing is known. */
export function getStatus(entry, now = new Date(), tz = 'Asia/Kolkata') {
  if (!entry) return null;
  if (entry.always) return { open: true, label: 'Open 24 hours' };
  const { day, min } = localParts(now, tz);
  const on = (d) => ((entry.days || []).includes(d) ? entry.sessions || [] : []);
  for (const [a, b] of on(day)) if (min >= toMin(a) && min < toMin(b)) return { open: true, label: `Open now, until ${fmt(b)}` };
  for (let k = 0; k < 8; k++) {
    const d = (day + k) % 7;
    for (const [a] of on(d)) {
      if (k === 0 && toMin(a) <= min) continue;
      const when = k === 0 ? 'today' : k === 1 ? 'tomorrow' : DAY[d];
      return { open: false, label: `Closed now, opens ${when} at ${fmt(a)}` };
    }
  }
  return { open: false, label: 'Closed' };
}
