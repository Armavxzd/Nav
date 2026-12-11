# Smart Hospital Doctor Mapping & Infection-Aware Navigation
## Complete Antigravity Roadmap (Hackathon Edition)

> **Goal:** Build an interactive hospital navigation web app: floor map + SVG overlay + JSON graph + shortest-path and infection-aware routing, using Antigravity's agents.
> **Source spec:** `smart_hospital_blueprint.md`
> **Honesty rule:** This is a software prototype. All distances and risk values are *illustrative simulation values*, not clinical data.

---

## 0. Big Picture

The spec reads like an image-generation prompt, but Antigravity is a coding IDE. So the winning approach is an **interactive web app**, not a static image:

```
Floor map image  ->  Room inventory  ->  graph.json (nodes + edges)
                                              |
                                  Router (Dijkstra, 2 strategies)
                                              |
                       Interactive SVG blueprint UI + route comparison
```

**Why this wins at a hackathon:** live demo, route toggling, blocked corridors, emergency mode, and an honest-limitations slide.

**Suggested stack (no build step, easy demo):** HTML + CSS + JavaScript, SVG overlay. Optional: Python FastAPI backend later.

**Required input:** your floor map image (`floorplan.png`). The agent cannot map rooms without it.

---

## 1. Timeline at a Glance

| Day | Phase | Output |
|---|---|---|
| 1 | Setup + floor-map analysis | `room_inventory.md` |
| 2 | Graph building | `graph.json` + node-placement tool |
| 3 | Routing engine + tests | `router.js` + passing tests |
| 4-5 | Interactive UI | Annotated blueprint app |
| 6 | Verification | `validation_report.md` |
| 7 | Polish + demo | README, PDF/PNG export, pitch |

> Short on time? Compress to 3 days: Phase 1+2 (day 1), Phase 3+4 (day 2), Phase 5+6 (day 3). Skip stretch goals.

---

## 2. Phase 0: Setup (30 min)

1. Install Antigravity and sign in with your Google account.
2. Create the project:

```
smart-hospital-nav/
├── docs/
│   └── spec.md                # smart_hospital_blueprint.md
├── assets/
│   └── floorplan.png          # your floor map
├── data/
│   └── graph.json
├── src/
│   ├── router.js
│   ├── app.js
│   └── styles.css
├── tests/
│   └── router.test.js
├── index.html
├── RULES.md
└── README.md
```

3. Create **`RULES.md`** (the agent re-reads this to stay honest):

```md
# Project Rules
1. Never invent doors, corridors, stairs, elevators, or exits. Mark unclear items `unverified`.
2. Every requested space has a mapping_status: confirmed | proposed | unmapped | not_present.
3. All distances and infection-risk values are labeled illustrative unless measured.
4. Never claim a lower risk score means a route is clinically safer.
5. Routes must follow connected edges only, ending at a room's doorway node (never room center).
6. Public routes must avoid staff-only, isolation, dirty-utility, and waste-holding areas.
7. Do not claim wheelchair accessibility without verified dimensions.
8. Color + symbols + text labels (map must be readable in grayscale).
9. Ask me when something is unclear instead of guessing.
```

4. Initialize Git: `git init` and commit after every phase.

---

## 3. Phase 1: Floor-Map Analysis (Day 1)

**Goal:** a verified inventory before writing any code.

### Prompt to paste into Antigravity
```
Read /docs/spec.md and RULES.md. Inspect /assets/floorplan.png.
1. List every visible room, corridor, entrance, exit, staircase, elevator and intersection.
2. Map the 30 requested spaces (reception/public, G101-G108, D101-D104, E101-E103,
   P101-P104, S101-S106) onto the plan with a mapping_status for each.
3. Do NOT guess. Mark anything unclear as unverified and list your questions for me.
4. Output /docs/room_inventory.md with columns: Room ID, Name, Department,
   Mapping Status, Access Type, Infection Zone, Doorway Node, Coordinates.
```

### Your job (human-in-the-loop)
- Answer the agent's questions (which room is Cardiology, where the emergency entrance is).
- Approve or reject every `proposed` assignment.

**Deliverable:** `room_inventory.md`

---

## 4. Phase 2: Navigation Graph (Days 1-2)

**Goal:** `graph.json` matching the real corridor layout.

### Steps
1. Define required nodes: N001 Main Entrance, N002 Reception Junction, N003 OPD Corridor Junction, N004 Diagnostic Junction, N005 Emergency Junction, N006 Patient Care Junction, N007 Pharmacy Junction. Mark any that don't exist as unresolved.
2. Add extra nodes at every real intersection and every room doorway.
3. Connect nodes only where a continuous, permitted passage exists.
4. Edge fields: `id, from, to, distance_m, accessible, public_access, restricted, infection_risk, risk_updated_at`.
5. Distances: pixel distance x a scale factor, flagged `illustrative_data: true` if no real scale exists.
6. Link every room to a doorway node via `destination_node`.

### Prompt: node-placement tool (saves hours)
```
Build a single-page tool (tools/node_editor.html) that loads /assets/floorplan.png.
Features: click to add a node (type + name + status), drag to move it,
click two nodes to create an edge (auto-calculate pixel distance, editable meters),
toggle edge flags (public/restricted/accessible), set infection_risk 0-1,
and export/import data/graph.json using the schema in /docs/spec.md section 14.
```

### Graph schema
```json
{
  "hospital_id": "HOSPITAL_DEMO_001",
  "units": "meters",
  "illustrative_data": true,
  "nodes": [
    { "id": "N001", "name": "Main Entrance", "type": "entrance", "x": 0, "y": 0, "mapping_status": "confirmed" }
  ],
  "edges": [
    { "id": "E001", "from": "N001", "to": "N002", "distance_m": 12,
      "accessible": true, "public_access": true, "restricted": false,
      "infection_risk": 0.1, "risk_updated_at": null }
  ],
  "rooms": [
    { "id": "G102", "name": "Cardiology", "department": "OPD",
      "destination_node": "N0xx", "mapping_status": "confirmed" }
  ]
}
```
*(Replace all example values with values from your real floor plan.)*

**Deliverable:** `data/graph.json`

---

## 5. Phase 3: Routing Engine (Days 2-3)

**Goal:** a tested router supporting both strategies.

### Requirements
- **Strategy A: Shortest distance** (Dijkstra).
- **Strategy B: Lower modeled infection risk**
  `Cost = alpha x normalized_distance + beta x infection_risk`
  with alpha and beta configurable.
- **Role filters:** patient, staff, emergency (controls which edges are allowed).
- **Blocked edges:** a temporarily closed corridor becomes unavailable and the route recalculates.
- Honest output: if no valid alternative route exists, say so.

### Prompt (tests first)
```
Write tests/router.test.js first, then src/router.js. Cover:
- N001 -> G102 returns a connected path ending at G102's doorway node
- Route A total distance equals the sum of its segment distances
- Route B risk score matches the graph values
- No restricted/staff-only/isolation edges appear in a patient-role route
- Blocking an edge forces a reroute or returns "no valid route"
- Every confirmed consultation room is reachable from N001
Run the tests in the terminal and fix failures.
```

**Deliverable:** passing tests + `router.js`

---

## 6. Phase 4: Interactive Blueprint UI (Days 4-5)

Build in layers (ask the agent to do one layer per task and review each):

| Layer | What to build |
|---|---|
| 1 | Floor-map image + SVG overlay |
| 2 | Room fills (see color table) + labels + icons |
| 3 | Nodes, doors, entrances/exits, hand-hygiene symbols |
| 4 | Legend, "illustrative data / not to scale" note, north arrow only if orientation known |
| 5 | Controls: start, destination, role, strategy, alpha/beta sliders |
| 6 | Route rendering: A = solid blue, B = dashed green, numbered waypoints, segment distances |
| 7 | Route comparison panel |
| 8 | Emergency mode: Emergency Entrance -> N005 -> E101 |
| 9 | Click a corridor to block it, then the route recalculates live |

### Color scheme (from your spec)
| Color | Meaning |
|---|---|
| Blue | Doctor consultation rooms |
| Green | Public areas and general patient corridors |
| Red | Emergency department |
| Orange (hatched) | Infection-control caution zones |
| Purple | Restricted-access areas |
| Black | Walls, entrances, exits, junctions |
| Yellow | Hand-hygiene stations |

Always pair color with an icon or text label so it works in grayscale.

### Route comparison panel
| Metric | Route A | Route B |
|---|---|---|
| Objective | Shortest distance | Lower estimated risk |
| Line style | Solid blue | Dashed green |
| Total distance | from graph | from graph |
| Risk score | from graph | from graph |
| Accessibility | validated | validated |
| Restricted violations | none | none |

**Deliverable:** working app (Output 1 + Output 4 of your spec)

---

## 7. Phase 5: Verification with the Browser Agent (Day 6)

### Prompt
```
Open the app in the browser and verify:
1. N001 -> G102 with both strategies; screenshot each result.
2. Every confirmed consultation room is reachable from N001.
3. No patient-role route passes through isolation, dirty utility, waste holding, or staff-only areas.
4. Labels don't overlap; route lines don't hide room IDs.
5. Blocking a corridor reroutes correctly.
6. Emergency mode shows Emergency Entrance -> N005 -> E101.
Produce /docs/validation_report.md with pass/fail for each item.
```

### Validation checklist (from spec section 15)
- [ ] Floor map inspected; layout preserved; unclear items marked unverified
- [ ] All 30 requested spaces have a mapping status
- [ ] Main and emergency entrances identified or marked unresolved
- [ ] Doors connect rooms to real corridors; corridors are continuous
- [ ] N001-N007 mapped or marked unresolved
- [ ] Every destination has a valid doorway node
- [ ] Distances measured or labeled illustrative
- [ ] Routes avoid walls and unauthorized restricted areas
- [ ] No wheelchair accessibility claim without verification
- [ ] Risk values configurable and labeled as simulation values
- [ ] Shortest and lower-risk N001 -> G102 routes valid (or "no alternative" stated)
- [ ] Segment totals and risk scores match the graph

---

## 8. Phase 6: Polish and Demo (Day 7)

### Exports
- PNG/PDF of the blueprint with legend and route comparison (landscape).
- `README.md` with architecture, how to run, and limitations.

### 3-minute demo script
1. **(20s) Problem:** patients get lost, and routes ignore infection-control concerns.
2. **(30s) Show the map:** colors, legend, room IDs.
3. **(40s) Search a doctor:** Main Entrance -> Cardiology, shortest route.
4. **(30s) Switch to the lower-risk route:** show the comparison panel.
5. **(30s) Block a corridor:** live reroute.
6. **(20s) Emergency mode:** direct path to triage.
7. **(10s) Limitations slide:** illustrative data, not clinically validated, not a construction drawing.

### Likely judge questions
- *"Where do risk values come from?"* They're configurable simulation values; real deployment would use hospital infection-control data.
- *"How does it scale?"* Graph JSON + role-based edge filters; multi-floor is an extension.
- *"Is it accurate?"* Distances are illustrative unless measured; unknowns are explicitly flagged.

---

## 9. Stretch Goals (only if time remains)
- Search by doctor name or specialty
- Time-based risk updates (simulated outbreak)
- Turn-by-turn text directions
- QR-code start points for mobile
- Multi-floor support (stairs/elevator edges)
- Dark mode / grayscale print mode

---

## 10. Antigravity Working Tips
- Use **planning mode** per phase; review the plan and artifacts before the agent writes code.
- **One phase per task or agent** so mistakes don't cascade.
- Keep `RULES.md` and the spec in the workspace so the agent keeps re-reading them.
- **Commit to Git after every phase.**
- Let the agent run tests and the browser itself; review the screenshots and recordings it produces.
- Antigravity updates often: check the current UI for exact feature names.

---

## 11. Final Deliverables Checklist
- [ ] `room_inventory.md` (Output 3)
- [ ] `graph.json` (Output 2)
- [ ] Interactive annotated blueprint (Output 1)
- [ ] Route demonstration with comparison panel (Output 4)
- [ ] `validation_report.md`
- [ ] `README.md` + exported PNG/PDF
- [ ] Demo script and limitations slide

> **Disclaimer to include in the app and slides:** Fictional software-prototype map. Not a construction document or clinically validated infection-control plan. All unverified dimensions, distances, and risk values are illustrative.
