# Smart Hospital Doctor Mapping and Infection-Aware Navigation System

## Project Objective

Generate a professional, detailed, top-down 2D architectural blueprint of a fictional, medium-sized, single-floor, multi-specialty hospital using the **floor map I provide** as the foundation.

The blueprint will support a healthcare navigation application that identifies doctor locations, calculates shortest paths, estimates infection-related route risks, avoids restricted areas, and guides patients through the hospital.

**Primary priorities**
- Use the provided floor map as the source layout.
- Clear, connected corridor networks.
- Readable room names and unique room IDs.
- Graph-based navigation nodes and edges.
- Infection-control zones represented as configurable data.
- Visually distinguishable navigation routes.
- Professional presentation suitable for a college-level healthcare hackathon.

---

## 1. Use the Provided Floor Map

I will provide a floor map as an image, PDF, or blueprint.

Before making changes:
1. Inspect the supplied map and identify visible rooms, corridors, entrances, exits, and intersections.
2. Preserve the existing architectural layout wherever possible.
3. Do not invent doors, corridors, or connections that are not visible or confirmed.
4. If any part of the plan is unclear, mark it as **unverified** and ask for clarification rather than guessing.
5. Adapt the requested hospital departments and room IDs to the actual plan. If a required room cannot be mapped confidently, list it as unresolved.

If the provided map is not a hospital floor plan, use it as the layout reference only where appropriate and identify any assumptions.

---

## 2. Hospital Size and Architectural Layout

Aim for a medium-sized hospital with approximately **25–35 rooms or enclosed spaces**, subject to the supplied floor plan.

### Architectural requirements
- Single-floor layout unless the provided map indicates otherwise.
- One main public entrance, if present or approved.
- One separate emergency entrance, if present or approved.
- Connected corridors with clearly visible intersections.
- Realistic, illustrative room dimensions where measurements are available.
- Clearly defined corridor widths where known.
- Two staircases and one elevator if present or requested; do not fabricate their locations.
- Clearly marked emergency exits where identified or confirmed.
- Wheelchair- and stretcher-accessible paths only where dimensions and access support this assessment.
- Clearly defined walls, doors, and access points.

Keep the annotated drawing compact enough for a landscape-oriented sheet while maintaining readable labels.

**Important:** This is a navigation prototype, not a construction drawing or a certification of building-code compliance.

---

## 3. Hospital Departments and Room Inventory

Map the following requested rooms onto the supplied floor plan where possible. Preserve existing room names and geometry; do not assign a room ID to a location unless the mapping is confirmed or clearly labeled as a proposed assignment.

### A. Reception and Public Area
- Main Entrance
- Reception and Registration Desk
- Information Desk
- General Waiting Area
- Public Washrooms

Place reception near the main entrance if the existing layout supports it.

### B. Doctor Consultation Rooms

Include eight consultation rooms with these requested IDs:

| Room ID | Department |
|---|---|
| G101 | General Medicine |
| G102 | Cardiology |
| G103 | Neurology |
| G104 | Orthopedics |
| G105 | Pediatrics |
| G106 | Dermatology |
| G107 | ENT |
| G108 | Gynecology |

Requirements:
- Give each room a clear label and separate doorway where present.
- Connect each room to a valid corridor route.
- Identify the OPD waiting area if present.
- Ensure all mapped consultation rooms can be reached from the main entrance through permitted corridors.

**Color:** Blue.

### C. Diagnostic Department

| Room ID | Department |
|---|---|
| D101 | Laboratory |
| D102 | X-ray |
| D103 | Ultrasound |
| D104 | Sample Collection |

Map these rooms where the floor plan supports it. If their locations are unknown, mark them as proposed/unassigned rather than assuming their locations.

### D. Emergency Department

| Room ID | Department |
|---|---|
| E101 | Emergency Reception and Triage |
| E102 | Emergency Treatment Room |
| E103 | Resuscitation Room |

Requirements:
- Map the emergency entrance and department where identifiable.
- Prefer a direct route from the emergency entrance to triage, if supported by the actual layout.
- Clearly distinguish emergency circulation from ordinary outpatient circulation.
- Do not invent emergency access points.

**Color:** Red.

### E. Patient Care

| Room ID | Department |
|---|---|
| P101 | General Ward |
| P102 | Private Patient Room |
| P103 | Isolation Room |
| P104 | Nursing Station |

Requirements:
- Map rooms where identifiable.
- Identify the isolation room as controlled access only if that function is confirmed or explicitly designated for the prototype.
- Avoid public shortcuts through designated isolation areas.
- Distinguish patient-care circulation from public OPD circulation.

**Color:** Green for general patient-care circulation and orange for designated infection-control caution areas.

### F. Hospital Support Areas

| Room ID | Department |
|---|---|
| S101 | Pharmacy |
| S102 | Medical Records |
| S103 | Administration |
| S104 | Staff Room |
| S105 | Clean Utility Room |
| S106 | Dirty Utility and Waste Holding Room |

Map these rooms only when their locations are visible or confirmed. Mark staff-only and controlled-access spaces appropriately.

**Color:** Purple for restricted-access areas, with orange caution markings where designated.

---

## 4. Room Count and Unmapped Spaces

The six departmental groups above contain **30 requested room/space entries** in total:
- 5 reception/public-area spaces
- 8 consultation rooms
- 4 diagnostic rooms
- 3 emergency rooms
- 4 patient-care rooms
- 6 support rooms

Some public-area functions may be desks within an open room rather than separate enclosed rooms. Distinguish enclosed rooms from open-area functions in the inventory.

Create a mapping status for every requested space:
- `confirmed` — visible on the plan or explicitly confirmed by the user
- `proposed` — suggested assignment awaiting approval
- `unmapped` — no reliable location identified
- `not_present` — absent from the supplied plan

Do not silently force all requested rooms into the floor map if the actual layout does not support them.

---

## 5. Blueprint Color Scheme and Symbols

Use a consistent, high-contrast color scheme.

| Color | Meaning |
|---|---|
| Blue | Doctor consultation rooms |
| Green | Public areas and general patient corridors |
| Red | Emergency department |
| Orange | Infection-control caution zones |
| Purple | Restricted-access areas |
| Black | Entrances, exits, walls, and corridor intersections |
| Yellow | Hand-hygiene stations |

### Visual marking requirements
- Blue room fills or borders for consultation rooms.
- Green fills or borders for public waiting areas and general corridors.
- Red fills or borders for emergency rooms.
- Orange hatching or translucent shading for designated infection-control caution zones.
- Purple fills or borders for restricted-access rooms.
- Black symbols for entrances, exits, walls, and junctions.
- Yellow symbols for hand-hygiene stations.
- Text labels and symbols in addition to color, so the map remains understandable if printed in grayscale.

Where zones overlap, use hatching, outlines, or secondary symbols to distinguish infection-control status from access restrictions.

Do not label an area as a real infection-risk zone without supporting information or explicit user designation.

---

## 6. Architectural Blueprint Markings

Include the following where supported by the source map:

### Room information
- Unique room IDs.
- Room or department names.
- Clear room boundaries.
- Door locations.
- Access points.
- Restricted-access markings.
- Isolation-room markings, if confirmed.
- Emergency and utility-room markings, if confirmed.

### Corridor information
- Clearly visible corridor paths.
- Corridor intersections.
- Directional arrows indicating connectivity.
- Approximate corridor distances in meters only when measured or explicitly labeled illustrative.
- Accessible-route markings only when supported by the plan or verified dimensions.
- Restricted or inaccessible passages.
- Emergency exit directions where known.

### Additional elements
- North arrow, if orientation is known; otherwise label it “orientation assumed.”
- Scale bar only if a scale or reliable measurement is available. Otherwise label it “not to scale.”
- Color legend.
- Navigation-node legend.
- Route legend.
- Note identifying illustrative dimensions and risk data.

Avoid unnecessary furniture, decorative elements, overlapping labels, and excessive text inside rooms.

---

## 7. Navigation Network and Graph-Based Routing

Represent the walkable hospital circulation network as a weighted graph:

**G = (V, E)**

Where:
- **V** represents navigation nodes.
- **E** represents walkable corridor connections.
- **Weight** represents distance or another documented route cost.

Nodes should represent actual corridor intersections, entrances, department access points, or destination doorways. Only connect nodes when a physically continuous and permitted passage exists.

### Required navigation nodes

| Node ID | Location |
|---|---|
| N001 | Main Entrance |
| N002 | Reception Junction |
| N003 | OPD Corridor Junction |
| N004 | Diagnostic Junction |
| N005 | Emergency Junction |
| N006 | Patient Care Junction |
| N007 | Pharmacy Junction |

These are required logical labels, not claims that all locations exist on the supplied plan. Assign them only after identifying matching locations. If a location is absent, mark it unresolved and propose an alternative for approval.

Add further nodes wherever needed to represent the real corridor geometry.

### Navigation requirements
1. Connect N001 to N002 only if the supplied map shows a continuous route.
2. Connect the OPD corridor to the main network where a valid passage exists.
3. Connect diagnostics to the main network through its actual access point.
4. Connect the emergency entrance to the emergency department where supported.
5. Connect patient-care corridors through valid access points.
6. Connect the pharmacy to an actual public corridor if present.
7. Connect every mapped consultation room through its real doorway.
8. Ensure all confirmed consultation rooms are reachable from N001, or document why they are not.
9. Ensure emergency triage is accessible from the emergency entrance where the plan permits.
10. Add nodes at all necessary intersections.
11. Exclude walls, closed rooms, restricted areas, and inaccessible doors from ordinary public routes.

### Corridor edge data

Each corridor edge should contain:
- Starting node ID.
- Ending node ID.
- Distance in meters.
- Accessibility status.
- Access restrictions.
- Illustrative infection-risk cost, if used.
- Whether public navigation is permitted.

Example structure (illustrative only):

| Edge ID | From | To | Distance | Access |
|---|---|---|---:|---|
| E001 | N001 | N002 | 12 m | Public |
| E002 | N002 | N003 | 8 m | Public |
| E003 | N003 | N004 | 10 m | Public |

These distances are examples, not measurements. Replace them with values measured from the provided map when a scale is available. Otherwise, explicitly label them as illustrative and ensure they are internally consistent with the drawing.

---

## 8. Room Access and Destination Mapping

Link every destination to a node at its actual doorway. Do not route to a room's center through a wall.

Example inventory:

| Destination | Room ID | Connected Doorway Node | Mapping Status |
|---|---|---|---|
| General Medicine | G101 | To be identified | Unmapped |
| Cardiology | G102 | To be identified | Unmapped |
| Neurology | G103 | To be identified | Unmapped |
| Orthopedics | G104 | To be identified | Unmapped |
| Pediatrics | G105 | To be identified | Unmapped |
| Dermatology | G106 | To be identified | Unmapped |
| ENT | G107 | To be identified | Unmapped |
| Gynecology | G108 | To be identified | Unmapped |
| Pharmacy | S101 | To be identified | Unmapped |
| Emergency Triage | E101 | To be identified | Unmapped |

Replace “To be identified” only after analyzing the supplied floor map and confirming the doorway connection.

---

## 9. Infection-Aware Navigation

Represent infection risk as a **configurable data attribute**, not as a permanent value inferred solely from a department name.

### Zones to identify when present or designated
1. Isolation-room access.
2. Emergency treatment area.
3. General OPD corridor.
4. Patient-care corridor.
5. Clean utility room.
6. Dirty utility and waste holding area.

Use orange shading and caution symbols where appropriate. Mark zone boundaries clearly.

### Infection-risk considerations

Actual risk may depend on:
- Current patient traffic.
- Isolation requirements.
- Cleaning and disinfection status.
- Airborne, droplet, or contact precautions.
- Temporary contamination or outbreak conditions.
- Access restrictions.
- Facility-specific infection-control policies.

Use illustrative values for a software demonstration unless the user provides approved facility data. Label them clearly as **simulation values**, not clinically validated infection probabilities.

### Suggested edge attributes

- `edge_id`
- `from_node`
- `to_node`
- `distance_m`
- `accessible`
- `public_access`
- `restricted`
- `infection_risk`
- `risk_updated_at`

Example:

| Edge ID | Distance | Illustrative Risk | Accessible |
|---|---:|---:|---|
| E001 | 12 m | 0.10 | Yes |
| E002 | 8 m | 0.20 | Yes |
| E003 | 10 m | 0.05 | Yes |

A suggested risk scale is 0–1, where 0 is the lowest modeled risk and 1 is the highest modeled risk. These values are illustrative only.

### Route optimization

Support two strategies:

**Strategy A — Shortest distance**
- Minimize total distance.
- Exclude routes that violate access or accessibility constraints.

**Strategy B — Lower estimated infection risk**
- Minimize a documented infection-risk cost.
- Use permitted and accessible corridors.
- Avoid designated caution zones where an appropriate alternative exists.

Optional combined cost function:

`Route Cost = α × Normalized Distance + β × Infection Risk Cost`

Where `α` and `β` are configurable weights. Normalize or otherwise scale distance and risk consistently.

Do not describe a lower modeled risk score as proof that a route is clinically safer.

---

## 10. Example Route: Main Entrance to Cardiology

**Start:** Main Entrance — N001  
**Destination:** Cardiology — G102

Display two routes only if the actual corridor network supports two distinct, valid paths.

### Route A — Shortest distance
- Solid blue line.
- Follow connected, permitted corridors.
- Mark each waypoint with a numbered circle.
- Show segment distances and total illustrative distance.
- End at the actual G102 doorway.

### Route B — Lower estimated risk
- Dashed green line.
- Follow a different valid path if available.
- Avoid designated caution zones when a suitable alternative exists.
- Mark every waypoint with a numbered circle.
- Show segment distances, total distance, and modeled risk score.
- End at the actual G102 doorway.

### Route comparison

| Metric | Route A | Route B |
|---|---|---|
| Objective | Shortest distance | Lower estimated risk |
| Line style | Solid blue | Dashed green |
| Total distance | Calculate from graph | Calculate from graph |
| Risk score | Calculate from graph | Calculate from graph |
| Accessibility | Validate against map/data | Validate against map/data |
| Restricted-area violations | None permitted | None permitted |

All distances and risk scores must match the graph used to draw the routes. Label simulated data as illustrative. If no valid alternative route exists, state that rather than inventing one.

---

## 11. Accessibility and Restricted-Zone Rules

Distinguish between:
- Public corridors.
- Staff-only corridors.
- Emergency-only access.
- Controlled clinical areas.
- Isolation-related access restrictions.
- Inaccessible passages.
- Temporarily closed corridors.

Rules:
1. Do not route through walls or closed rooms.
2. Do not route through restricted staff-only areas for ordinary public journeys.
3. Do not use isolation access as a public shortcut.
4. Do not use dirty utility or waste holding areas as shortcuts.
5. Respect door and corridor accessibility attributes.
6. Preserve emergency access where the layout supports it.
7. Provide wheelchair-accessible public routes only when verified by dimensions or confirmed by the user.
8. Mark temporarily blocked corridors as unavailable edges.
9. Ensure every route segment connects to the next.
10. Show endpoints and destination doorways clearly.

Access permissions should be configurable according to user role.

---

## 12. Emergency Navigation

Where the map supports it, show:

**Emergency Entrance → Emergency Junction → E101 Emergency Reception and Triage**

Connect the treatment and resuscitation rooms to the emergency circulation network if those rooms are present and their doors are identified.

Mark emergency entrances, exits, treatment rooms, resuscitation room, and stretcher routes where confirmed.

Do not route ordinary public navigation through emergency-only passages unless the access model permits it.

---

## 13. Visual Design and Rendering Requirements

Create a professional architectural drawing suitable for a college hackathon presentation.

### Required visual characteristics
- Strict top-down 2D view.
- Landscape orientation.
- High-resolution output.
- Clear room boundaries and consistent wall representation.
- Realistic door symbols.
- Connected corridors.
- Readable room IDs and names.
- Distinct department colors.
- Entrances and exits.
- Navigation nodes and junctions.
- Directional arrows.
- Corridor distances where supported.
- Infection-control caution markings.
- Restricted-access markings.
- North arrow and scale bar when justified by the source.
- Complete legend.
- Route comparison panel.

### Avoid
- 3D perspective or isometric views.
- Excessive furniture or decoration.
- Overlapping labels.
- Tiny unreadable text.
- Unconnected corridors.
- Doors opening into walls.
- Routes passing through rooms or walls.
- Route lines obscuring room IDs.
- Inconsistent node IDs.
- Unsupported infection-risk claims.
- Invented architectural features presented as facts.

---

## 14. Suggested Deliverables

If the tools support multiple outputs, produce:

### Output 1 — Annotated hospital blueprint
Use the provided floor map and show the mapped rooms, entrances, exits, corridor network, navigation nodes, infection-control zones, restricted areas, routes, and legend.

### Output 2 — Navigation graph JSON

Use a machine-readable representation of the real mapped corridor network. Example schema:

```json
{
  "hospital_id": "HOSPITAL_DEMO_001",
  "units": "meters",
  "illustrative_data": true,
  "nodes": [
    {
      "id": "N001",
      "name": "Main Entrance",
      "type": "entrance",
      "x": 10,
      "y": 20,
      "mapping_status": "proposed"
    },
    {
      "id": "N002",
      "name": "Reception Junction",
      "type": "intersection",
      "x": 22,
      "y": 20,
      "mapping_status": "proposed"
    }
  ],
  "edges": [
    {
      "id": "E001",
      "from": "N001",
      "to": "N002",
      "distance_m": 12,
      "accessible": true,
      "public_access": true,
      "restricted": false,
      "infection_risk": 0.1
    }
  ],
  "rooms": [
    {
      "id": "G102",
      "name": "Cardiology",
      "department": "OPD",
      "destination_node": "REPLACE_WITH_CONFIRMED_DOORWAY_NODE",
      "mapping_status": "unmapped"
    }
  ]
}
```

The coordinates and values are examples only. Replace them with values matching the supplied floor plan. Do not leave placeholder nodes in a final validated graph.

### Output 3 — Room inventory
Include:
- Room ID.
- Room name.
- Department.
- Mapping status.
- Access type.
- Infection-control zone, if designated.
- Destination doorway node.
- Coordinates, if available.

### Output 4 — Route demonstration
Include:
- Ordered waypoint IDs.
- Segment distances.
- Total distance.
- Modeled infection-risk cost.
- Accessibility validation.
- Restricted-zone validation.

---

## 15. Validation Checklist

### Floor-map validation
- [ ] Supplied floor map inspected.
- [ ] Existing layout preserved wherever possible.
- [ ] Unclear details marked unverified.
- [ ] No unsupported doors or corridors invented.
- [ ] All requested spaces assigned a mapping status.

### Architectural validation
- [ ] Approximate room count documented.
- [ ] Main and emergency entrances identified or marked unresolved.
- [ ] Staircases and elevator identified only if present or confirmed.
- [ ] Emergency exits marked where known.
- [ ] Doors connect rooms to actual corridors.
- [ ] Corridor connections are physically continuous.
- [ ] Labels are readable.

### Navigation validation
- [ ] Required nodes N001–N007 mapped or marked unresolved.
- [ ] Additional nodes added at necessary intersections.
- [ ] Every confirmed consultation room is reachable from N001, or the limitation is documented.
- [ ] Every destination has a valid doorway connection.
- [ ] Distances match measurements or are labeled illustrative.
- [ ] Every edge connects valid nodes.
- [ ] Routes avoid walls, inaccessible rooms, and unauthorized restricted areas.
- [ ] Wheelchair accessibility is not claimed without adequate information.

### Infection-control validation
- [ ] Designated zones are marked.
- [ ] Risk values are configurable.
- [ ] Illustrative values are labeled.
- [ ] No unsupported clinical risk claims are made.

### Route validation
- [ ] Shortest route connects N001 to G102.
- [ ] Lower-risk route connects N001 to G102 if a valid alternative exists.
- [ ] All waypoints follow connected edges.
- [ ] Both routes terminate at the G102 doorway.
- [ ] Segment and total distances are consistent.
- [ ] Risk scores match the graph.
- [ ] No route violates access restrictions.

---

## 16. Final Instruction

Use the **floor map I provide** as the primary architectural reference. Produce a clear, professional, landscape-oriented 2D hospital blueprint and, where possible, a matching machine-readable navigation graph.

Prioritize accurate mapping, physically valid corridor connectivity, readable room IDs, accessible routing, configurable infection-risk data, and honest documentation of unknowns.

The final deliverable should support:
1. Doctor room identification.
2. Patient navigation.
3. Shortest-path calculation.
4. Infection-aware route selection.
5. Restricted-zone avoidance.
6. Emergency navigation.
7. Graph-based routing.
8. Future interactive hospital mapping.

**Important:** This is a fictional software-prototype map, not a construction document or a clinically validated infection-control plan. All unverified dimensions, route distances, and infection-risk values must be clearly labeled until checked against the supplied floor map, facility measurements, and applicable hospital policies.
