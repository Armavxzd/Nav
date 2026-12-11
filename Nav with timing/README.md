# Smart Hospital — Doctor Mapping & Infection-Aware Navigation

An interactive, zero-build-step hospital navigation web application built on a single-floor architectural blueprint (`1024 × 682 px`), featuring a machine-readable corridor-and-doorway graph (`data/graph.json`), Dijkstra-based shortest-distance and infection-aware routing (`src/router.js`), live corridor blocking, role-based access control, emergency triage routing, and a visual node/edge graph editor (`tools/node_editor.html`).

> **Disclaimer:** Fictional software-prototype map. Not a construction document or a clinically validated infection-control plan. All unverified dimensions, distances, and infection-risk values are **illustrative simulation data**.

---

## Project Structure

```text
├── assets/
│   └── floorplan.jpg            # Source hospital floor map (1024 x 682 px)
├── data/
│   └── graph.json               # 74-node, 78-edge weighted navigation graph + 35 rooms
├── docs/
│   ├── spec.md                  # Full project specification
│   ├── antigravity_hackathon_roadmap.md
│   ├── room_inventory.md        # Verified inventory of all 30 requested spaces + extras
│   └── validation_report.md     # Checklist & route verification metrics
├── src/
│   ├── router.js                # Dijkstra shortest-path & weighted infection-risk router
│   ├── app.js                   # Interactive SVG overlay, controls, comparison & PNG export
│   └── styles.css               # Responsive + landscape print/PDF + grayscale mode styles
├── tests/
│   └── router.test.js           # 9 automated unit tests (node --test)
├── tools/
│   └── node_editor.html         # Visual node/edge placement & graph.json import/export tool
├── index.html                   # Patient check-in (login)
├── guide.html                   # Simple patient navigation + referral flow
├── staff.html                   # Advanced planner (original app)
├── package.json
└── RULES.md                     # Project honesty & safety rules
```

---

## Pages
| Page | Audience | Purpose |
|---|---|---|
| `index.html` | Patients | Check-in: name, age, **first visit (primary)** or **referral (secondary)**, department, mobility needs, one-tap Emergency |
| `guide.html` | Patients | One-route-at-a-time map, plain-language directions, "I have arrived" stop flow, and a **referral panel** (tests, another specialist, pharmacy/exit) that re-routes from the current room |
| `staff.html` | Staff / demo | Original advanced planner: route A/B comparison, corridor blocking, infection presets, PNG/PDF export |

Patient journey: Primary = Reception, then the chosen doctor (General Medicine if unsure). Secondary = Reception (show referral), then the specialist. After any consultation the patient can add a referral stop (lab, scan, another specialist) and is guided from the room they are in.

## Run and Deploy
```bash
npm test        # router, risk-score and voice-command tests
npm start       # production static server on $PORT (default 3000), GET /healthz for health checks
```
No build step and no dependencies. Deploy options:
- **Any Node host** (Render, Railway, Azure App Service): start command `npm start`; health check `/healthz`.
- **Docker:** `docker build -t smart-hospital . && docker run -p 8080:8080 smart-hospital`
- **Static hosts** (Netlify, Vercel, GitHub Pages): publish the repo root as-is; `server.js`, `docs/` and `tests/` are simply unused.

`server.js` only serves the whitelisted app files (docs, tests, tools and server code return 404) and sets security headers including a CSP.

> The patient form is intake only, not authentication. `staff.html` has no access control, so put it behind your host's auth or remove it before a real hospital rollout.

## Chatbot (Groq)
A floating "Ask for help" chat appears on `guide.html` when a Groq key is configured. The model only **chooses a destination**; the app's own router draws the route, so the AI cannot invent corridors. Emergency words (English, Hindi, Marathi starter list) skip the AI and offer the Emergency route immediately.

```bash
cp .env.example .env      # Windows: copy .env.example .env
# edit .env and set GROQ_API_KEY=your_key   (key from console.groq.com)
npm start                 # prints "chatbot ON"
```
- The key stays on the server (`/api/chat`); the browser never sees it. `.env` is git- and docker-ignored.
- On hosts, set `GROQ_API_KEY` (and optionally `GROQ_MODEL`) as environment variables in the dashboard.
- Check `GROQ_MODEL` against console.groq.com/docs/models; model names change.
- Only the typed question and the last few chat turns are sent, never the patient's name or age.
- Needs the Node server. On static hosts (Netlify, GitHub Pages) the chat button simply does not appear.

## OPD timings
Edit `data/opd_timings.json` (the shipped hours are typical assumed values, not a real hospital timetable). Per room id: `days` (0=Sun to 6=Sat) and `sessions` as 24-hour `["09:00","13:00"]` pairs, one pair per session, or `"always": true`. Times are read in `timezone` (default `Asia/Kolkata`) whatever the device clock zone is. The patient page shows "Open now, until 1:00 PM" or "Closed now, opens tomorrow at 9:00 AM", marks closed departments in the referral list, and the voice guide mentions it. `npm test` validates the file.

## Key Features
- **Dual-Strategy Routing:** Side-by-side comparison of **Route A** (solid blue, shortest distance) and **Route B** (dashed green, lower modeled infection-risk exposure using `Cost = α × Normalized Distance + β × Risk Exposure`).
- **Role-Based Access Control:** `Patient / Public` routes strictly avoid staff-only rooms (`S102–S106`, `STAFF_ONLY`), `P103 Isolation Room`, and `emergency_only` passages.
- **Live Corridor Blocking:** Click any corridor edge on the blueprint to close it and watch both routes recalculate immediately.
- **Infection Scenario Presets & Weight Sliders:** Switch between *Baseline*, *OPD Respiratory Surge*, and *East Wing / Isolation Caution*, or tune `α` and `β` live.
- **Emergency Mode:** One-click jump to `Emergency Entrance → E102 → E101 Emergency Reception & Triage`.
- **Accessibility & Export:** Grayscale verification toggle (symbols + labels + hatching), PNG export, and landscape Print/PDF support.

---

## Honest Limitations
1. Distances are illustrative estimates derived from the blueprint's `1:100` scale bar (`~0.15625 m/px`), not on-site laser measurements.
2. Wheelchair accessibility is flagged unverified (`wheelchair_verified: false`) until corridor and door clear widths are measured.
3. Infection-risk values (`0–1`) are configurable simulation inputs, not clinical probabilities; a lower modeled risk score does not prove clinical safety.
4. No elevator is present on the supplied single-floor blueprint (`ELEVATOR: not_present`).
