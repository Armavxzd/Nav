/**
 * Route risk score (0-100) for patients. ILLUSTRATIVE model, not clinical advice.
 * Built from the per-corridor infection_risk values already in data/graph.json.
 *
 *   exposure  = sum(segment.risk * segment.distance_m / 10)        (same as router.totalRiskExposure)
 *   peak      = highest single-segment risk on the route
 *   m         = vulnerability multiplier (age, slower walking = more time in corridors), capped at 2
 *   score     = 100 * ( 0.6 * (1 - e^(-exposure*m / 1.5))  +  0.4 * min(1, peak*m) )
 *
 * Why: exposure rewards short walks through clean corridors; peak stops one very crowded
 * corridor from being hidden by an otherwise short route. Constants (1.5, 0.6/0.4, bands)
 * are tuned on the demo graph only and must be re-calibrated with a hospital's infection-control team.
 */
export const BANDS = [
  { max: 25, label: 'Low', color: '#0B7A6E' },
  { max: 50, label: 'Moderate', color: '#9A5B00' },
  { max: 101, label: 'High', color: '#C8202F' }
];
const WALK_SPEED = { none: 1.2, walking_support: 0.7, wheelchair: 0.7, stretcher: 0.7 };

export function vulnerabilityMultiplier({ age, mobility = 'none' } = {}) {
  const a = Number(age);
  const ageFactor = Number.isFinite(a) && (a < 5 || a >= 65) ? 1.25 : 1;
  const timeFactor = 1.2 / (WALK_SPEED[mobility] ?? 1.2); // more minutes in the corridor per metre
  return Math.min(2, Number((ageFactor * timeFactor).toFixed(2)));
}

export function bandFor(score) { return BANDS.find(b => score < b.max) || BANDS[BANDS.length - 1]; }

export function scoreRoute(route, { age, mobility, nodes } = {}) {
  const segs = route?.segments || [];
  const m = vulnerabilityMultiplier({ age, mobility });
  const exposure = segs.reduce((s, x) => s + x.infection_risk * (x.distance_m / 10), 0);
  const hot = segs.reduce((best, x) => (!best || x.infection_risk > best.infection_risk ? x : best), null);
  const peak = hot ? hot.infection_risk : 0;
  const raw = 0.6 * (1 - Math.exp(-(exposure * m) / 1.5)) + 0.4 * Math.min(1, peak * m);
  const score = Math.max(0, Math.min(100, Math.round(raw * 100)));
  const nm = (id) => nodes?.get(id)?.name || id;
  const where = hot && peak >= 0.3 ? `${nm(hot.from)} to ${nm(hot.to)}` : null;
  const why = [
    where ? `Busiest stretch: ${where} (${Math.round(peak * 100)} on the 0-100 corridor scale).` : 'No high-risk corridor on this route.',
    m > 1 ? `Adjusted up by x${m} for your age or walking pace.` : ''
  ].filter(Boolean).join(' ');
  return { score, band: bandFor(score), exposure: Number(exposure.toFixed(2)), peak, multiplier: m, hotspot: where, why };
}
