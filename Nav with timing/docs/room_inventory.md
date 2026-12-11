# Smart Hospital Room & Feature Inventory

> **Source Map:** [`assets/floorplan.jpg`](../assets/floorplan.jpg) (`1024 × 682 px`, single-floor landscape blueprint)  
> **Disclaimer:** Fictional software-prototype map. Not a construction document or a clinically validated infection-control plan. All unverified dimensions, distances, and infection-risk values are illustrative simulation data.

---

## 1. Requested 30 Hospital Spaces (Spec Section 3 & 4)

| # | Room ID | Name | Department | Space Type | Mapping Status | Access Type | Infection Zone | Doorway Node | Bounds / Coordinates (`px`) | Notes |
|---:|---|---|---|---|---|---|---|---|---|---|
| 1 | `MAIN_ENT` | Main Entrance | Reception & Public | Entrance | `confirmed` | Public | General public | `N001` | `(152, 466)` | Double-door public entrance at bottom-left |
| 2 | `REC_DESK` | Reception & Registration | Reception & Public | Open-area desk | `confirmed` | Public | General public | `N_REC` `(248, 368)` | `x:184..314, y:330..396` | Open counter in lobby; connects to `N002` & `N004` |
| 3 | `INFO_DESK` | Information Desk | Reception & Public | Enclosed room | `confirmed` | Public | General public | `D_INFO` `(124, 384)` | `x:20..124, y:356..414` | Door on east wall opening to `N001–N002` corridor |
| 4 | `GEN_WAIT` | General Waiting Area | Reception & Public | Open-area space | `confirmed` | Public | General public | `N_WAIT` `(248, 430)` | `x:184..314, y:398..464` | Open seating south of Reception Desk |
| 5 | `WASH_PUB` | Public Washrooms | Reception & Public | Enclosed room | `confirmed` | Public | General public | `D_WASH` `(124, 326)` | `x:20..124, y:294..352` | Door on east wall opening to `N001–N002` corridor |
| 6 | `G101` | General Medicine | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G101` `(162, 140)` | `x:86..176, y:62..140` | South door onto top OPD corridor just east of `N003` |
| 7 | `G102` | Cardiology | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G102` `(194, 140)` | `x:180..264, y:62..140` | South door onto top OPD corridor |
| 8 | `G103` | Neurology | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G103` `(282, 140)` | `x:268..354, y:62..140` | South door onto top OPD corridor |
| 9 | `G104` | Orthopedics | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G104` `(430, 140)` | `x:358..444, y:62..140` | South door onto top OPD corridor west of hygiene alcove |
| 10 | `G105` | Pediatrics | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G105` `(554, 140)` | `x:492..566, y:62..140` | South door onto top corridor west of `N006` |
| 11 | `G106` | Dermatology | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G106` `(588, 140)` | `x:570..666, y:62..140` | South door onto top corridor at `N006` |
| 12 | `G107` | ENT | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G107` `(684, 140)` | `x:670..734, y:62..140` | South door onto top corridor |
| 13 | `G108` | Gynecology | Doctor Consultation (OPD) | Enclosed room | `confirmed` | Public / OPD | General OPD | `D_G108` `(752, 140)` | `x:738..814, y:62..140` | South door onto top corridor |
| 14 | `D101` | Laboratory | Diagnostic | Enclosed room | `confirmed` | Controlled / Diagnostic | Restricted-purple (on plan) | `D_D101` `(224, 178)` | `x:198..276, y:178..268` | North door onto top OPD corridor (`x:224, y:178`) |
| 15 | `D102` | X-ray | Diagnostic | Enclosed room | `confirmed` | Controlled / Diagnostic | Restricted-purple (on plan) | `D_D102` `(286, 178)` | `x:278..320, y:178..268` | North door onto top OPD corridor (`x:286, y:178`) |
| 16 | `D103` | Ultrasound | Diagnostic | Enclosed room | `confirmed` | Controlled / Diagnostic | Restricted-purple (on plan) | `D_D103` `(358, 178)` | `x:322..386, y:178..268` | North door onto top OPD corridor (`x:358, y:178`) |
| 17 | `D104` | Sample Collection | Diagnostic | Enclosed room | `confirmed` | Controlled / Diagnostic | Restricted-purple (on plan) | `D_D104` `(430, 178)` | `x:388..450, y:178..268` | North door onto top OPD corridor (`x:430, y:178`) |
| 18 | `E101` | Emergency Reception & Triage | Emergency | Enclosed room | `confirmed` | Emergency | Emergency treatment area | `D_E101` `(760, 400)` | `x:656..760, y:388..466` | West wall against `N005` corridor is solid; doorway connects east into `E102`/`E103` vestibule |
| 19 | `E102` | Emergency Treatment Room | Emergency | Enclosed room | `confirmed` | Emergency | Emergency treatment area | `D_E102` `(778, 386)` | `x:762..882, y:406..466` | Receives `Emergency Entrance` directly on east wall `(882, 432)`; connects north to `N007` corridor |
| 20 | `E103` | Resuscitation Room | Emergency | Enclosed room | `confirmed` | Emergency | Emergency treatment area | `D_E103` `(798, 396)` | `x:798..882, y:344..406` | Open south/west to `E102` & emergency vestibule |
| 21 | `P101` | General Ward | Patient Care | Enclosed room | `confirmed` | Patient Care | Caution zone (orange) | `D_P101` `(570, 178)` | `x:530..602, y:178..268` | North door onto top corridor west of `N006` |
| 22 | `P102` | Private Room | Patient Care | Enclosed room | `confirmed` | Patient Care | Caution zone (orange) | `D_P102` `(644, 178)` | `x:604..678, y:178..268` | North door onto top corridor east of `N006` |
| 23 | `P103` | Isolation Room | Patient Care | Enclosed room | `confirmed` | Controlled / Isolation | High caution (biohazard) | `D_P103` `(704, 268)` *(unverified threshold)* | `x:682..756, y:178..268` | Enclosed with double-dashed border & biohazard symbol; exact doorway threshold is faint (`unverified`); never used as shortcut |
| 24 | `P104` | Nursing Station | Patient Care | Enclosed / Semi-open | `confirmed` | Patient Care / Staff | Caution zone (orange) | `D_P104` `(480, 178)` | `x:452..528, y:178..268` | North door onto top corridor; houses hand-hygiene station |
| 25 | `S101` | Pharmacy | Hospital Support | Enclosed room | `confirmed` | Public | General public | `D_S101` `(448, 342)` | `x:374..476, y:342..400` | North door onto `13 m` corridor east of `N004` *(Note: physically near `N004`, not `N007`)* |
| 26 | `S102` | Medical Records | Hospital Support | Enclosed room | `confirmed` | Staff / Controlled | None designated | `D_S102` `(476, 398)` | `x:374..476, y:402..464` | Door on east wall connecting into `S103 Administration` |
| 27 | `S103` | Administration | Hospital Support | Enclosed room | `confirmed` | Staff / Controlled | None designated | `D_S103` `(582, 382)` | `x:480..582, y:342..464` | Door on east wall opening to `8 m` corridor south of `N005` |
| 28 | `S104` | Staff Room | Hospital Support | Enclosed room | `confirmed` | Staff-only | Restricted (purple) | `D_S104` `(816, 198)` | `x:816..882, y:174..234` | Door on west wall opening to east corridor |
| 29 | `S105` | Clean Utility | Hospital Support | Enclosed room | `confirmed` | Staff-only | Restricted / Clean utility | `D_S105` `(816, 260)` | `x:816..882, y:236..292` | Door on west wall opening to east corridor |
| 30 | `S106` | Dirty Utility & Waste Holding | Hospital Support | Enclosed room | `confirmed` | Staff-only | Restricted + Caution | `D_S106` `(816, 314)` | `x:816..882, y:294..342` | Door on west wall beside `N007`; public routes excluded |

---

## 2. Additional Visible Spaces & Architectural Elements

| ID | Name | Category | Mapping Status | Access Type | Doorway / Position (`px`) | Notes |
|---|---|---|---|---|---|---|
| `OPD_WAIT` | OPD Waiting Area | Public waiting | `confirmed` | Public | `D_OPD_N` `(72, 178)`, `D_OPD_E` `(140, 214)` | Two openings connecting to west `8 m` corridor & `7 m` corridor |
| `S1` | Staircase (S1) | Vertical circulation | `confirmed` | Staff / General | `D_S1` `(70, 166)` | Top-left purple staircase; door opens south |
| `S2` | Staircase (S2) | Vertical circulation | `confirmed` | Staff / General | `D_S2` `(828, 168)` | Top-right purple staircase; door opens south |
| `ELEVATOR` | Elevator | Vertical circulation | `not_present` | N/A | N/A | **Not visible anywhere on supplied single-floor plan** |
| `EMERG_ENT` | Emergency Entrance | Entrance | `confirmed` | Emergency | `(882, 432)` | Red arrow on far east wall entering `E102` |
| `EMERG_ANNEX` | Unlabeled Emergency Room (North of E101) | Emergency (unlabeled) | `unverified` | Emergency | `D_E_ANNEX` `(760, 376)` | Pink room (`x:656..760, y:312..386`) with door to `3 m` corridor; function unverified |
| `STAFF_ONLY` | Restricted Access (Staff Only) | Restricted support | `confirmed` | Staff-only | `D_STAFF` `(638, 444)` | Purple room with red no-entry icon at bottom (`x:554..652, y:444..486`) |
| `WEST_EXIT` | West Exterior Side Door | Exit | `confirmed` | Public / Exit | `(16, 444)` | Exterior door on bottom-left foyer west wall |
| `HYG_1..4` | Hand-Hygiene Stations (4x) | Infection control | `confirmed` | Public / Staff | `(350,448)`, `(516,456)`, `(468,96)`, `(460,232)` | Yellow hand-washing symbols at lobby, admin corridor, OPD alcove, & P104 |

---

## 3. Required Navigation Nodes (`N001–N007`) & Source-Plan Discrepancies

| Node ID | Logical Name | Status on Plan | Coordinates (`px`) | Honest Notes & Discrepancies |
|---|---|---|---|---|
| `N001` | Main Entrance | `confirmed` | `(152, 434)` | Directly inside Main Entrance double doors |
| `N002` | Reception Junction | `confirmed` | `(178, 294)` | 4-way corridor intersection north of Reception |
| `N003` | OPD Corridor Junction | `confirmed` | `(178, 162)` | Northwest OPD corridor junction |
| `N004` | Diagnostic Junction | `confirmed` | `(350, 312)` | On central corridor; connects Reception/Pharmacy area to central loop *(no direct doorway into D103 above it — D101–D104 doors face the north corridor!)* |
| `N005` | Emergency Junction | `confirmed` | `(633, 312)` | Intersection west of Emergency block; note `E101`'s west wall has NO door here — emergency access enters from east `Emergency Entrance` or `N007` |
| `N006` | Patient Care Junction | `confirmed` | `(608, 162)` | On top corridor between `G105`/`G106` and `P101`/`P102` |
| `N007` | Pharmacy Junction *(labeled on plan)* | `confirmed` *(misnamed on plan)* | `(788, 298)` | On the source image, `N007` is placed at the east junction adjacent to `S106 Dirty Utility`, `P103 Isolation`, and the `3 m` Emergency corridor — whereas `S101 Pharmacy` is actually near `N004`! |

### Additional Source-Plan Discrepancies Documented
1. **Printed Example Route Box (`Carddology` typo & invalid shortcut):** The bottom-right example box on the source image spells Cardiology `"Carddology"` and lists `N001 -> N004 (9 m) -> N006 (8 m) -> G102 (6 m)`. On the actual drawing, `N004` and `N006` are separated by enclosed rooms (`D104`, `P104`) with **no vertical corridor** between them. Our graph and router strictly follow **physically continuous corridors only** and never route through walls.
2. **Inconsistent Printed Corridor Labels:** The vertical corridor `N001 -> N002` is labeled `19 m` on the map but `5 m` in the image's bottom-right legend box. Our graph calculates consistent illustrative distances derived from the `1:100` scale bar (`~0.156 m/px`, flagged `illustrative_data: true`).
3. **Wheelchair Accessibility:** Corridor widths and door clear widths are not dimensionally certified on the blueprint, so `wheelchair_verified` is flagged `false` (`illustrative_accessibility: true` for wide corridors only, with no building-code claim).
