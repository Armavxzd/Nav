# Validation Report — Smart Hospital Navigation Prototype

> **Date:** 2026-12-10  
> **Scope:** Verification of `data/graph.json`, `src/router.js`, `tests/router.test.js`, `docs/room_inventory.md`, and web UI (`index.html`, `src/app.js`, `src/styles.css`).  
> **Note on Browser Check:** Live automated Chrome DevTools inspection could not connect because Chrome remote debugging (`DevToolsActivePort`) was not active on the host environment. All graph, routing, and accessibility-rule checks were verified via `node --test tests/router.test.js` (9/9 passing) and direct blueprint pixel-grid inspection.

---

## 1. Spec Section 15 Checklist

| Check | Status | Evidence / Notes |
|---|---|---|
| Floor map inspected; layout preserved; unclear items marked `unverified` | **PASS** | Inspected `assets/floorplan.jpg` (`1024×682 px`) with coordinate grid. Marked `P103` doorway threshold and unlabeled pink emergency annex as `unverified`. |
| All 30 requested spaces have a `mapping_status` | **PASS** | Documented in `docs/room_inventory.md` (`confirmed` / `unverified`), plus `S1`, `S2`, `STAFF_ONLY`, and `ELEVATOR` (`not_present`). |
| Main and emergency entrances identified | **PASS** | `N001` / `ENT_MAIN` `(152, 466)` and `ENT_EMERG` `(882, 432)` mapped to exact door locations. |
| Doors connect rooms to real corridors; corridors continuous | **PASS** | Every room terminates at its doorway node (`D_*`); no routes pass through walls (avoiding the invalid `N004 -> N006` wall shortcut printed in the source image's bottom-right example box). |
| `N001–N007` mapped and discrepancies documented | **PASS** | All 7 nodes mapped; documented that `N007` is labeled on the east junction near `S106`/`P103` while `S101 Pharmacy` is near `N004`. |
| Distances measured or labeled illustrative | **PASS** | Derived consistently from `1:100` scale bar (`~0.15625 m/px`) and flagged `illustrative_data: true`. |
| Wheelchair accessibility not claimed without verification | **PASS** | `wheelchair_verified: false` in `data/graph.json`; UI table labels accessibility as `Illustrative*` (unverified). |
| Risk values configurable and labeled as simulation values | **PASS** | Edge `infection_risk` (`0–1`), scenario presets, and `α/β` sliders are live-configurable and labeled as illustrative simulation data. |
| `N001 -> G102` shortest & lower-risk routes valid | **PASS** | Verified in `tests/router.test.js` and Node run (see metrics below). |
| Segment totals and risk scores match graph | **PASS** | Asserted in `tests/router.test.js` (`9/9` passing). |
| Every confirmed consultation room (`G101–G108`) reachable from `N001` | **PASS** | Asserted in `tests/router.test.js`. |
| No restricted/staff-only/isolation/dirty-utility edges in patient routes | **PASS** | Asserted across all confirmed public rooms in `tests/router.test.js`. |
| Blocking a corridor reroutes or reports "no valid route" | **PASS** | Verified in `tests/router.test.js`. |
| Live Chrome DevTools UI screenshot verification | **PENDING (Host Chrome Debugging Off)** | Static server served cleanly; interactive UI ready for manual browser launch via `npx serve` / Node HTTP server. |

---

## 2. Verified Route Demonstration (`N001 → G102 Cardiology` & Emergency)

| Metric | Route A (Shortest Distance) | Route B (Lower Modeled Risk, `α=0.15, β=0.85`) | Emergency (`ENT_EMERG → E101`) |
|---|---|---|---|
| **Line Style** | Solid Blue | Dashed Green | Solid Blue (Emergency Role) |
| **Ordered Waypoints** | `N001 → C_INFO → C_WASH → N002 → C_OPD_W → N003 → C_G102 → D_G102` | `N001 → N_WAIT → J_LOBBY_E → N004 → C_S101 → N005 → C_C2 → C_P103 → N007 → C_S105 → C_S104 → J_NE → C_G108 → C_G107 → C_P102 → N006 → C_G106 → C_G105 → J_HYG_TOP → C_G104_D104 → C_D103 → C_G103_D102 → C_D101 → C_G102 → D_G102` | `ENT_EMERG → D_E102 → D_E101` |
| **Total Distance (Illustrative)** | `50 m` | `239.9 m` | `20.2 m` |
| **Modeled Risk Exposure** | `2.158` | `1.138` | `—` |
| **Mean Risk (0–1)** | `0.432` | `0.047` | `—` |
| **Restricted Violations** | `0` | `0` | `0` |
