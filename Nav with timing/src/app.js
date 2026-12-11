import { compareRoutes } from './router.js';
import { getSession } from './auth.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const SCENARIOS = {
  baseline: {},
  opd_surge: {
    // Elevate West OPD waiting & G101-G104 corridor risk
    E014: 0.95, E015: 0.95, E016: 0.85, E017: 0.70, E020: 0.75, E022: 0.65
  },
  east_caution: {
    // Elevate East corridor near S106 & P103 so routes prefer West/Central when possible
    E054: 0.85, E055: 0.85, E063: 0.80, E065: 0.80, E051: 0.60, E053: 0.60,
    E014: 0.20, E015: 0.20
  }
};

const state = {
  graph: null,
  nodeMap: new Map(),
  startNodeId: 'N001',
  roomId: 'G102',
  role: 'patient',
  strategyMode: 'both',
  alpha: 0.15,
  beta: 0.85,
  preset: 'baseline',
  blockedEdgeIds: new Set(),
  activeTab: 'A',
  emergencyMode: false,
  lastComparison: null
};

const el = {
  roomSearch: document.getElementById('roomSearch'),
  startSelect: document.getElementById('startSelect'),
  destSelect: document.getElementById('destSelect'),
  roleSelect: document.getElementById('roleSelect'),
  strategySelect: document.getElementById('strategySelect'),
  presetSelect: document.getElementById('presetSelect'),
  alphaSlider: document.getElementById('alphaSlider'),
  betaSlider: document.getElementById('betaSlider'),
  alphaVal: document.getElementById('alphaVal'),
  betaVal: document.getElementById('betaVal'),
  blockedList: document.getElementById('blockedList'),
  btnClearBlocked: document.getElementById('btnClearBlocked'),
  userBadge: document.getElementById('userBadge'),
  btnAuth: document.getElementById('btnAuth'),
  btnEmergency: document.getElementById('btnEmergency'),
  btnGrayscale: document.getElementById('btnGrayscale'),
  btnExportPng: document.getElementById('btnExportPng'),
  btnPrint: document.getElementById('btnPrint'),
  statusBanner: document.getElementById('statusBanner'),
  hoverInfo: document.getElementById('hoverInfo'),
  routeAlert: document.getElementById('routeAlert'),
  directionsList: document.getElementById('directionsList'),
  tabRouteA: document.getElementById('tabRouteA'),
  tabRouteB: document.getElementById('tabRouteB'),
  gZones: document.getElementById('gZones'),
  gNetwork: document.getElementById('gNetwork'),
  gHygiene: document.getElementById('gHygiene'),
  gNodes: document.getElementById('gNodes'),
  gRoutes: document.getElementById('gRoutes'),
  gWaypoints: document.getElementById('gWaypoints'),
  layerZones: document.getElementById('layerZones'),
  layerNetwork: document.getElementById('layerNetwork'),
  layerNodes: document.getElementById('layerNodes'),
  layerHygiene: document.getElementById('layerHygiene'),
  layerLabels: document.getElementById('layerLabels')
};

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

async function init() {
  const res = await fetch('data/graph.json');
  state.graph = await res.json();
  state.nodeMap = new Map(state.graph.nodes.map(n => [n.id, n]));

  applyAuthSession();
  populateSelects();
  bindEvents();
  renderStaticLayers();
  recalculateAndRender();
}

function applyAuthSession() {
  const session = getSession();
  if (!session) return;

  el.userBadge.textContent = session.displayName;
  el.btnAuth.textContent = 'Edit Patient Info';

  state.role = session.role || 'patient';
  el.roleSelect.value = state.role;

  if (session.department && state.graph.rooms.some(r => r.id === session.department)) {
    state.roomId = session.department;
  }

  if (session.mobility && session.mobility !== 'none') {
    el.hoverInfo.textContent = `Mobility: ${session.mobilityLabel} Accessibility dimensions on this prototype map are illustrative/unverified.`;
  }

  if (session.emergencyMode) {
    state.emergencyMode = true;
    state.startNodeId = 'ENT_EMERG';
    state.roomId = 'E101';
    state.strategyMode = 'shortest';
    el.btnEmergency.classList.add('active');
    el.strategySelect.value = 'shortest';
  }
}

function populateSelects(searchFilter = '') {
  const q = searchFilter.trim().toLowerCase();

  // Start points
  const startCandidates = state.graph.nodes.filter(n =>
    n.type === 'entrance' || n.type === 'emergency_entrance' || /^N00[1-7]$/.test(n.id)
  );
  el.startSelect.innerHTML = startCandidates
    .map(n => `<option value="${n.id}" ${n.id === state.startNodeId ? 'selected' : ''}>${n.id} — ${n.name}</option>`)
    .join('');

  // Destinations grouped by department
  const groups = new Map();
  for (const r of state.graph.rooms) {
    if (r.id === 'MAIN_ENT') continue;
    const text = `${r.id} ${r.name} ${r.department} ${r.specialty || ''}`.toLowerCase();
    if (q && !text.includes(q)) continue;
    if (!groups.has(r.department)) groups.set(r.department, []);
    groups.get(r.department).push(r);
  }

  let html = '';
  for (const [dept, rooms] of groups.entries()) {
    html += `<optgroup label="${dept}">`;
    for (const r of rooms) {
      const badge = r.mapping_status === 'unverified' ? ' [Unverified]' : (r.restricted ? ' [Restricted]' : '');
      html += `<option value="${r.id}" ${r.id === state.roomId ? 'selected' : ''}>${r.id} — ${r.name}${badge}</option>`;
    }
    html += `</optgroup>`;
  }
  el.destSelect.innerHTML = html || '<option value="">No matching rooms</option>';
  if (q && el.destSelect.options.length > 0 && ![...el.destSelect.options].some(o => o.value === state.roomId)) {
    state.roomId = el.destSelect.options[0].value;
    el.destSelect.value = state.roomId;
  }
}

function bindEvents() {
  el.roomSearch.addEventListener('input', (e) => {
    populateSelects(e.target.value);
    recalculateAndRender();
  });

  el.startSelect.addEventListener('change', (e) => {
    state.startNodeId = e.target.value;
    state.emergencyMode = false;
    el.btnEmergency.classList.remove('active');
    recalculateAndRender();
  });

  el.destSelect.addEventListener('change', (e) => {
    if (!e.target.value) return;
    state.roomId = e.target.value;
    state.emergencyMode = false;
    el.btnEmergency.classList.remove('active');
    recalculateAndRender();
  });

  el.roleSelect.addEventListener('change', (e) => {
    state.role = e.target.value;
    recalculateAndRender();
  });

  el.strategySelect.addEventListener('change', (e) => {
    state.strategyMode = e.target.value;
    recalculateAndRender();
  });

  el.presetSelect.addEventListener('change', (e) => {
    state.preset = e.target.value;
    renderNetworkLayer();
    recalculateAndRender();
  });

  el.alphaSlider.addEventListener('input', (e) => {
    state.alpha = parseFloat(e.target.value);
    el.alphaVal.textContent = state.alpha.toFixed(2);
    recalculateAndRender();
  });

  el.betaSlider.addEventListener('input', (e) => {
    state.beta = parseFloat(e.target.value);
    el.betaVal.textContent = state.beta.toFixed(2);
    recalculateAndRender();
  });

  el.btnClearBlocked.addEventListener('click', () => {
    state.blockedEdgeIds.clear();
    renderNetworkLayer();
    renderBlockedChips();
    recalculateAndRender();
  });

  el.btnEmergency.addEventListener('click', () => {
    state.emergencyMode = !state.emergencyMode;
    el.btnEmergency.classList.toggle('active', state.emergencyMode);
    if (state.emergencyMode) {
      state.role = 'emergency';
      state.startNodeId = 'ENT_EMERG';
      state.roomId = 'E101';
      state.strategyMode = 'shortest';
    } else {
      state.role = 'patient';
      state.startNodeId = 'N001';
      state.roomId = 'G102';
      state.strategyMode = 'both';
    }
    el.roleSelect.value = state.role;
    el.startSelect.value = state.startNodeId;
    el.destSelect.value = state.roomId;
    el.strategySelect.value = state.strategyMode;
    recalculateAndRender();
  });

  el.btnGrayscale.addEventListener('click', () => {
    document.body.classList.toggle('grayscale-mode');
    el.btnGrayscale.classList.toggle('active');
  });

  el.btnPrint.addEventListener('click', () => window.print());
  el.btnExportPng.addEventListener('click', exportBlueprintPng);

  el.tabRouteA.addEventListener('click', () => { state.activeTab = 'A'; updateDirectionsPanel(); });
  el.tabRouteB.addEventListener('click', () => { state.activeTab = 'B'; updateDirectionsPanel(); });

  for (const [chk, group] of [
    [el.layerZones, el.gZones],
    [el.layerNetwork, el.gNetwork],
    [el.layerNodes, el.gNodes],
    [el.layerHygiene, el.gHygiene]
  ]) {
    chk.addEventListener('change', () => {
      group.style.display = chk.checked ? '' : 'none';
    });
  }
  el.layerLabels.addEventListener('change', () => recalculateAndRender());
}

function renderStaticLayers() {
  // Zone overlays (orange hatching for caution, purple hatching for restricted)
  el.gZones.innerHTML = '';
  for (const room of state.graph.rooms) {
    if (!room.bounds) continue;
    const [x, y, w, h] = room.bounds;
    if (room.caution_zone) {
      el.gZones.appendChild(svgEl('rect', {
        x, y, width: w, height: h,
        fill: 'url(#cautionHatch)',
        stroke: '#ea580c',
        'stroke-width': 1.5,
        'stroke-dasharray': '5 3',
        rx: 2
      }));
    } else if (room.restricted) {
      el.gZones.appendChild(svgEl('rect', {
        x, y, width: w, height: h,
        fill: 'url(#restrictedHatch)',
        stroke: '#7c3aed',
        'stroke-width': 1.2,
        rx: 2
      }));
    }
  }

  // Hygiene station badges
  el.gHygiene.innerHTML = '';
  for (const h of state.graph.hygiene_stations || []) {
    const g = svgEl('g', { transform: `translate(${h.x}, ${h.y})` });
    g.appendChild(svgEl('circle', { r: 8, fill: '#facc15', stroke: '#854d0e', 'stroke-width': 1.5, opacity: 0.9 }));
    const txt = svgEl('text', { x: 0, y: 3.5, 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 800, fill: '#422006' });
    txt.textContent = 'H';
    g.appendChild(txt);
    el.gHygiene.appendChild(g);
  }

  // Key junction badges (N001-N007)
  el.gNodes.innerHTML = '';
  for (const n of state.graph.nodes) {
    if (!/^N00[1-7]$/.test(n.id) && n.type !== 'emergency_entrance') continue;
    const g = svgEl('g', { transform: `translate(${n.x}, ${n.y})` });
    g.appendChild(svgEl('circle', {
      r: n.id === 'ENT_EMERG' ? 8 : 6,
      fill: n.id === 'ENT_EMERG' ? '#dc2626' : '#0f172a',
      stroke: '#ffffff',
      'stroke-width': 1.5
    }));
    const lbl = svgEl('text', {
      x: 0, y: -9, 'text-anchor': 'middle',
      'font-size': 8.5, 'font-weight': 700, fill: '#0f172a',
      paintOrder: 'stroke', stroke: '#ffffff', 'stroke-width': 2.5
    });
    lbl.textContent = n.id === 'ENT_EMERG' ? 'EMERG' : n.id;
    g.appendChild(lbl);
    el.gNodes.appendChild(g);
  }

  renderNetworkLayer();
}

function renderNetworkLayer() {
  el.gNetwork.innerHTML = '';
  const overrides = SCENARIOS[state.preset] || {};

  for (const edge of state.graph.edges) {
    const a = state.nodeMap.get(edge.from);
    const b = state.nodeMap.get(edge.to);
    if (!a || !b) continue;

    const risk = overrides[edge.id] ?? edge.infection_risk;
    const isBlocked = state.blockedEdgeIds.has(edge.id);

    let stroke = '#0284c7';
    if (edge.emergency_only) stroke = '#dc2626';
    else if (edge.restricted || edge.isolation_zone || edge.dirty_utility_zone) stroke = '#7c3aed';
    else if (risk >= 0.5) stroke = '#ea580c';

    const vis = svgEl('line', {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      stroke,
      'stroke-width': isBlocked ? 4 : 2.2,
      'stroke-opacity': isBlocked ? 0.95 : 0.42,
      'stroke-dasharray': edge.restricted ? '3 3' : '',
      class: 'edge-vis' + (isBlocked ? ' blocked' : '')
    });

    const hit = svgEl('line', {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      class: 'edge-hit'
    });

    hit.addEventListener('mouseenter', () => {
      const accessLabel = edge.emergency_only ? 'Emergency-only' : (edge.restricted ? 'Restricted' : 'Public');
      el.hoverInfo.textContent =
        `${edge.id} (${edge.from} ↔ ${edge.to}) • ${edge.distance_m} m (illustrative) • Risk: ${risk.toFixed(2)} • ${accessLabel}` +
        (isBlocked ? ' [BLOCKED — click to reopen]' : ' [Click to block]');
    });

    hit.addEventListener('click', () => {
      if (state.blockedEdgeIds.has(edge.id)) state.blockedEdgeIds.delete(edge.id);
      else state.blockedEdgeIds.add(edge.id);
      renderNetworkLayer();
      renderBlockedChips();
      recalculateAndRender();
    });

    el.gNetwork.appendChild(vis);
    el.gNetwork.appendChild(hit);

    if (isBlocked) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const badge = svgEl('g', { transform: `translate(${mx}, ${my})`, style: 'pointer-events:none' });
      badge.appendChild(svgEl('circle', { r: 7, fill: '#dc2626', stroke: '#fff', 'stroke-width': 1.5 }));
      const xTxt = svgEl('text', { x: 0, y: 3, 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 800, fill: '#fff' });
      xTxt.textContent = '✕';
      badge.appendChild(xTxt);
      el.gNetwork.appendChild(badge);
    }
  }
}

function renderBlockedChips() {
  if (state.blockedEdgeIds.size === 0) {
    el.blockedList.innerHTML = '<span class="empty-note">None blocked</span>';
    return;
  }
  el.blockedList.innerHTML = [...state.blockedEdgeIds]
    .map(id => `<button class="chip" data-edge="${id}" title="Click to unblock">${id} ✕</button>`)
    .join('');

  el.blockedList.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.blockedEdgeIds.delete(btn.dataset.edge);
      renderNetworkLayer();
      renderBlockedChips();
      recalculateAndRender();
    });
  });
}

function recalculateAndRender() {
  const riskOverrides = SCENARIOS[state.preset] || {};
  const comparison = compareRoutes(state.graph, {
    startNodeId: state.startNodeId,
    roomId: state.roomId,
    role: state.role,
    alpha: state.alpha,
    beta: state.beta,
    blockedEdgeIds: [...state.blockedEdgeIds],
    riskOverrides
  });

  state.lastComparison = comparison;
  drawRoutes(comparison);
  updateComparisonTable(comparison);
  updateDirectionsPanel();
}

function drawRoutes({ routeA, routeB, samePath }) {
  el.gRoutes.innerHTML = '';
  el.gWaypoints.innerHTML = '';

  const showA = state.strategyMode === 'both' || state.strategyMode === 'shortest';
  const showB = state.strategyMode === 'both' || state.strategyMode === 'lower_risk';

  if (showA && routeA.found) {
    drawPolylineRoute(routeA, {
      color: '#1d4ed8',
      width: 4.5,
      dash: '',
      offset: showB && routeB.found && samePath ? -2 : 0,
      badgeFill: '#1d4ed8'
    });
  }

  if (showB && routeB.found) {
    drawPolylineRoute(routeB, {
      color: '#15803d',
      width: 4,
      dash: '8 5',
      offset: showA && routeA.found && samePath ? 2.5 : 0,
      badgeFill: '#15803d'
    });
  }

  // Start & Destination Pins
  const startNode = state.nodeMap.get(state.startNodeId);
  const destId = routeA.destinationNodeId || routeB.destinationNodeId;
  const destNode = destId ? state.nodeMap.get(destId) : null;

  if (startNode) drawEndpointPin(startNode.x, startNode.y, 'S', '#0f172a');
  if (destNode) drawEndpointPin(destNode.x, destNode.y, 'D', '#dc2626');
}

function drawPolylineRoute(route, { color, width, dash, offset, badgeFill }) {
  const pts = route.waypoints.map(id => {
    const n = state.nodeMap.get(id);
    return `${n.x + offset},${n.y + offset}`;
  });

  el.gRoutes.appendChild(svgEl('polyline', {
    points: pts.join(' '),
    fill: 'none',
    stroke: '#ffffff',
    'stroke-width': width + 2.5,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'stroke-opacity': 0.85
  }));

  el.gRoutes.appendChild(svgEl('polyline', {
    points: pts.join(' '),
    fill: 'none',
    stroke: color,
    'stroke-width': width,
    'stroke-dasharray': dash,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }));

  if (!el.layerLabels.checked) return;

  // Numbered waypoint circles (skip very tight doorway duplicate clutter, keep key turns & destination)
  route.waypoints.forEach((id, idx) => {
    if (idx === 0 || idx === route.waypoints.length - 1) return;
    const n = state.nodeMap.get(id);
    const prev = state.nodeMap.get(route.waypoints[idx - 1]);
    if (Math.hypot(n.x - prev.x, n.y - prev.y) < 18) return;

    const g = svgEl('g', { transform: `translate(${n.x + offset}, ${n.y + offset})` });
    g.appendChild(svgEl('circle', { r: 6.5, fill: badgeFill, stroke: '#ffffff', 'stroke-width': 1.2 }));
    const t = svgEl('text', { x: 0, y: 2.8, 'text-anchor': 'middle', 'font-size': 7.5, 'font-weight': 800, fill: '#ffffff' });
    t.textContent = String(idx);
    g.appendChild(t);
    el.gWaypoints.appendChild(g);
  });
}

function drawEndpointPin(x, y, label, fill) {
  const g = svgEl('g', { transform: `translate(${x}, ${y})`, filter: 'url(#pillShadow)' });
  g.appendChild(svgEl('circle', { r: 10, fill, stroke: '#ffffff', 'stroke-width': 2 }));
  const t = svgEl('text', { x: 0, y: 3.5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#ffffff' });
  t.textContent = label;
  g.appendChild(t);
  el.gWaypoints.appendChild(g);
}

function updateComparisonTable({ routeA, routeB, samePath }) {
  const setVal = (id, v) => { document.getElementById(id).textContent = v; };

  setVal('cmpDistA', routeA.found ? `${routeA.totalDistance_m} m` : 'No route');
  setVal('cmpDistB', routeB.found ? `${routeB.totalDistance_m} m` : 'No route');
  setVal('cmpRiskA', routeA.found ? routeA.totalRiskExposure.toFixed(2) : '—');
  setVal('cmpRiskB', routeB.found ? routeB.totalRiskExposure.toFixed(2) : '—');
  setVal('cmpAvgA', routeA.found ? routeA.averageRisk.toFixed(2) : '—');
  setVal('cmpAvgB', routeB.found ? routeB.averageRisk.toFixed(2) : '—');
  setVal('cmpViolA', routeA.found ? String(routeA.restrictedViolations) : '—');
  setVal('cmpViolB', routeB.found ? String(routeB.restrictedViolations) : '—');

  el.routeAlert.className = 'alert hidden';
  if (state.emergencyMode) {
    el.statusBanner.textContent = 'EMERGENCY MODE ACTIVE';
    el.statusBanner.className = 'status-pill emergency';
  } else if (!routeA.found && !routeB.found) {
    el.statusBanner.textContent = 'No Valid Route';
    el.statusBanner.className = 'status-pill error';
    el.routeAlert.textContent = routeA.message;
    el.routeAlert.className = 'alert error';
  } else if (samePath) {
    el.statusBanner.textContent = `${state.startNodeId} → ${state.roomId} (Single Optimal Path)`;
    el.statusBanner.className = 'status-pill';
    el.routeAlert.textContent = 'Route A and Route B converge on the same corridor path under current weights/restrictions.';
    el.routeAlert.className = 'alert';
  } else {
    el.statusBanner.textContent = `${state.startNodeId} → ${state.roomId} (2 Distinct Routes)`;
    el.statusBanner.className = 'status-pill';
  }
}

function updateDirectionsPanel() {
  el.tabRouteA.classList.toggle('active', state.activeTab === 'A');
  el.tabRouteB.classList.toggle('active', state.activeTab === 'B');

  const cmp = state.lastComparison;
  if (!cmp) return;
  const route = state.activeTab === 'A' ? cmp.routeA : cmp.routeB;

  if (!route.found) {
    el.directionsList.innerHTML = `<li>${route.message}</li>`;
    return;
  }

  el.directionsList.innerHTML = route.segments
    .map(seg => {
      const fromName = state.nodeMap.get(seg.from)?.name || seg.from;
      const toName = state.nodeMap.get(seg.to)?.name || seg.to;
      return `<li>
        <strong>${seg.from} → ${seg.to}</strong> (${seg.distance_m} m)
        <span class="seg-meta">${fromName} to ${toName} • Risk: ${seg.infection_risk.toFixed(2)}</span>
      </li>`;
    })
    .join('');
}

function exportBlueprintPng() {
  const svg = document.getElementById('blueprintSvg');
  const serializer = new XMLSerializer();
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 682;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 1024, 682);

    // Clone SVG without base <image> so SVG overlay draws cleanly over raster image
    const clone = svg.cloneNode(true);
    const baseImg = clone.querySelector('#baseFloorplan');
    if (baseImg) baseImg.remove();
    const svgBlob = new Blob([serializer.serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const overlay = new Image();
    overlay.onload = () => {
      ctx.drawImage(overlay, 0, 0, 1024, 682);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = `hospital_route_${state.startNodeId}_to_${state.roomId}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    overlay.src = url;
  };
  img.src = 'assets/floorplan.jpg';
}

init();
