import { findRoute } from './router.js';
import { getSession } from './auth.js';
import { scoreRoute } from './risk.js';
import { initChat } from './chat.js';
import { getStatus } from './timings.js';
import { canSpeak, canListen, speak, stopSpeaking, startListening, stopListening } from './voice.js';

const $ = (id) => document.getElementById(id);

const session = getSession();
if (!session) location.replace('index.html');

const graph = await (await fetch('data/graph.json')).json();

let timings = { rooms: {} };
try {
    timings = await (await fetch('data/opd_timings.json')).json();
} catch {
    /* timings are optional */
}

const status = (id) => getStatus(timings.rooms?.[id], new Date(), timings.timezone);

const nodes = new Map(graph.nodes.map(n => [n.id, n]));
const rooms = new Map(graph.rooms.map(r => [r.id, r]));

const S = { stops: [], idx: 0, start: 'N001', quiet: false };

const needsAccess = ['wheelchair', 'stretcher'].includes(session.mobility);
const speed = session.mobility === 'none' ? 1.2 : 0.7;
const role = session.emergencyMode ? 'emergency' : 'patient';

// Emergency contact number
const ER_CONTACT = '+1-800-555-1234';

if (session.emergencyMode) {
    S.stops = ['E101'];
    S.start = 'ENT_EMERG';
} else {
    S.stops = ['REC_DESK', session.department || 'G101'];
}

$('hello').textContent = `Hello, ${session.name}`;

const starts = graph.nodes.filter(n =>
    n.type === 'entrance' ||
    n.type === 'emergency_entrance' ||
    /^N00[1-7]$/.test(n.id)
);

$('start').innerHTML = starts.map(n =>
    `<option value="${n.id}">${n.name}</option>`
).join('');

$('start').value = S.start;

$('start').onchange = (e) => {
    S.start = e.target.value;
    render();
};

$('quiet').onchange = (e) => {
    S.quiet = e.target.checked;
    render();
};


// ========================================
// EMERGENCY POP-UP
// ========================================

$('sos').onclick = () => {

    const popup = document.createElement('div');

    popup.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99999;
        padding: 20px;
    `;

    const box = document.createElement('div');

    box.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 16px;
        text-align: center;
        width: 340px;
        max-width: 100%;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3);
        font-family: Arial, sans-serif;
    `;

    box.innerHTML = `
        <div style="font-size:45px;">🚨</div>

        <h2 style="color:#dc2626; margin:10px 0;">
            Emergency Room
        </h2>

        <p style="color:#555;">
            For emergency assistance, contact the ER.
        </p>

        <div style="
            background:#fff1f2;
            padding:15px;
            border-radius:10px;
            margin:20px 0;
        ">
            <p style="margin:0 0 8px; color:#555;">
                ER Contact Number
            </p>

            <h2 style="margin:0; color:#dc2626;">
                ${ER_CONTACT}
            </h2>
        </div>

        <a href="tel:${ER_CONTACT}"
           style="
                display:block;
                background:#dc2626;
                color:white;
                padding:13px;
                border-radius:8px;
                text-decoration:none;
                font-weight:bold;
                margin-bottom:12px;
           ">
            📞 Call Emergency Room
        </a>

        <button id="startEmergency"
            style="
                background:#14253B;
                color:white;
                padding:13px;
                border:0;
                border-radius:8px;
                width:100%;
                cursor:pointer;
                font-weight:bold;
            ">
            Start Emergency Navigation
        </button>

        <button id="closeEmergency"
            style="
                margin-top:10px;
                padding:11px;
                border:0;
                background:#eee;
                border-radius:8px;
                width:100%;
                cursor:pointer;
            ">
            Close
        </button>
    `;

    popup.appendChild(box);
    document.body.appendChild(popup);

    // Start emergency navigation
    box.querySelector('#startEmergency').onclick = () => {

        popup.remove();

        S.stops = ['E101'];
        S.idx = 0;
        S.start = 'ENT_EMERG';

        $('start').value = 'ENT_EMERG';

        render();
    };

    // Close pop-up
    box.querySelector('#closeEmergency').onclick = () => {
        popup.remove();
    };

};


$('arrived').onclick = () => {

    const here = rooms.get(S.stops[S.idx]).destination_node;

    if (S.idx < S.stops.length - 1) {
        S.idx++;
        S.start = here;

        $('start').value =
            nodes.has(here) &&
            [...$('start').options].some(o => o.value === here)
                ? here
                : S.start;

    } else {
        S.done = true;
    }

    render();
};


$('back').onclick = () => {
    if (S.idx > 0) {
        S.idx--;
        S.done = false;
        S.start = 'N001';
        $('start').value = 'N001';
        render();
    }
};

$('done').onclick = () => {
    sessionStorage.removeItem('sh_auth_user');
    location.href = 'index.html';
};


const chip = (r) => {
    const st = status(r.id);

    return `<button class="chip" data-room="${r.id}">
        ${r.name}${st && !st.open ? ' (closed now)' : ''}
    </button>`;
};

const pick = (ids) => ids.map(i => rooms.get(i)).filter(Boolean);


function fillReferral() {

    const cur = S.stops[S.stops.length - 1];

    $('tests').innerHTML = pick(['D101', 'D102', 'D103', 'D104'])
        .map(chip).join('');

    $('specs').innerHTML = pick([
        'G101', 'G102', 'G103', 'G104',
        'G105', 'G106', 'G107', 'G108'
    ])
        .filter(r => r.id !== cur)
        .map(chip).join('');

    $('after').innerHTML = pick(['S101', 'MAIN_ENT'])
        .map(chip).join('');

    $('referral').querySelectorAll('.chip').forEach(b => b.onclick = () => {

        const id = b.dataset.room;

        S.start = rooms.get(S.stops[S.idx]).destination_node;
        S.stops.push(id);
        S.idx = S.stops.length - 1;
        S.done = false;

        render();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}


function compass(route) {

    const pts = route.waypoints.map(id => nodes.get(id));
    const out = [];

    let acc = 0;

    for (let i = 1; i < pts.length; i++) {

        acc += route.segments[i - 1].distance_m;

        if (i === pts.length - 1) {
            out.push(`Arrive at ${route.room.name}. Walk ${Math.round(acc)} m from the last turn.`);
            break;
        }

        const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];

        const ang = Math.atan2(
            (b.x - a.x) * (c.y - b.y) -
            (b.y - a.y) * (c.x - b.x),

            (b.x - a.x) * (c.x - b.x) +
            (b.y - a.y) * (c.y - b.y)
        ) * 180 / Math.PI;

        if (Math.abs(ang) > 40) {
            out.push(
                `Walk ${Math.round(acc)} m to ${b.name}, then turn ${ang > 0 ? 'right' : 'left'}.`
            );

            acc = 0;
        }
    }

    return out;
}


function drawMap(route, color) {

    const pts = route.waypoints.map(id => nodes.get(id));

    if (!pts.length) return;

    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);

    const pad = 70;

    let w = Math.max(
        Math.max(...xs) - Math.min(...xs) + pad * 2,
        330
    );

    let h = Math.max(
        Math.max(...ys) - Math.min(...ys) + pad * 2,
        220
    );

    if (w / h < 1.5) {
        w = h * 1.5;
    } else {
        h = w / 1.5;
    }

    const x = Math.min(
        Math.max((Math.min(...xs) + Math.max(...xs)) / 2 - w / 2, 0),
        1024 - w
    );

    const y = Math.min(
        Math.max((Math.min(...ys) + Math.max(...ys)) / 2 - h / 2, 0),
        682 - h
    );

    const d = pts.map((p, i) =>
        `${i ? 'L' : 'M'}${p.x} ${p.y}`
    ).join(' ');

    const a = pts[0];
    const z = pts[pts.length - 1];

    const s = w / 700;

    $('map').setAttribute(
        'viewBox',
        `${Math.max(x, 0)} ${Math.max(y, 0)} ${Math.min(w, 1024)} ${Math.min(h, 682)}`
    );

    $('map').innerHTML = `
        <image href="assets/floorplan.jpg" width="1024" height="682"/>

        <path d="${d}"
            fill="none"
            stroke="#fff"
            stroke-width="${11 * s}"
            stroke-linecap="round"
            stroke-linejoin="round"/>

        <path class="route"
            pathLength="1"
            d="${d}"
            stroke="${color}"
            stroke-width="${6 * s}"/>

        <g class="pin">

            <circle cx="${a.x}" cy="${a.y}"
                r="${8 * s}"
                fill="#14253B"
                stroke="#fff"
                stroke-width="${2 * s}"/>

            <text x="${a.x + 12 * s}"
                y="${a.y - 10 * s}"
                font-size="${17 * s}">
                You are here
            </text>

            <circle cx="${z.x}" cy="${z.y}"
                r="${10 * s}"
                fill="${color}"
                stroke="#fff"
                stroke-width="${2 * s}"/>

            <text x="${z.x + 12 * s}"
                y="${z.y + 22 * s}"
                font-size="${17 * s}">
                ${route.room.name}
            </text>

        </g>
    `;
}


const routeFor = (roomId, strategy, emergency) =>
    findRoute(graph, {
        startNodeId: S.start,
        roomId,
        role: emergency ? 'emergency' : role,
        requireAccessible: needsAccess,
        strategy
    });


function renderRisk(route, room, emergency) {

    const el = $('risk');

    S.risk = null;

    if (emergency) {
        el.hidden = true;
        return;
    }

    const opt = {
        age: session.age,
        mobility: session.mobility,
        nodes
    };

    const r = S.risk = scoreRoute(route, opt);

    let html = `
        <div class="risk-head">
            <b>Route risk score</b>
            <span class="badge" style="background:${r.band.color}">
                ${r.score}/100 ${r.band.label}
            </span>
        </div>

        <div class="bar" aria-hidden="true">
            <i style="width:${r.score}%;background:${r.band.color}"></i>
        </div>

        <p class="note">
            ${r.why} Illustrative model, not medical advice.
        </p>
    `;

    const alt = routeFor(
        room.id,
        S.quiet ? 'shortest' : 'lower_risk',
        false
    );

    if (!S.quiet && alt.found) {

        const a = scoreRoute(alt, opt);

        const extra = Math.round(
            alt.totalDistance_m - route.totalDistance_m
        );

        if (a.score <= r.score - 10 && extra > 0) {

            html += `
                <button class="btn ghost" id="useQuiet" type="button">
                    Quieter route: score ${a.score},
                    ${extra} m longer
                    (about ${Math.ceil(extra / speed / 60)} min)
                </button>
            `;
        }
    }

    el.innerHTML = html;
    el.hidden = false;

    const b = $('useQuiet');

    if (b) {
        b.onclick = () => {
            S.quiet = true;
            $('quiet').checked = true;
            render();
        };
    }
}


function render() {

    const room = rooms.get(S.stops[S.idx]);
    const emergency = S.stops[S.idx] === 'E101';

    $('stepper').textContent = S.done
        ? 'All stops completed'
        : `Stop ${S.idx + 1} of ${S.stops.length}`;

    $('stops').innerHTML = S.stops.map((id, i) =>
        `<li class="${i < S.idx || S.done ? 'done' : i === S.idx ? 'now' : ''}">
            ${rooms.get(id).name}
        </li>`
    ).join('');

    $('back').hidden = S.idx === 0;
    $('referral').hidden = !S.done || emergency;

    if (!$('referral').hidden) {
        fillReferral();
    }

    const route = routeFor(
        room.id,
        S.quiet ? 'lower_risk' : 'shortest',
        emergency
    );

    $('alert').hidden = true;

    if (!route.found) {

        $('title').textContent = `Go to ${room.name}`;
        $('meta').textContent = '';
        $('steps').innerHTML = '';

        S.lines = [];

        $('risk').hidden = true;
        $('alert').hidden = false;

        $('alert').textContent =
            'We could not find a walkable route from here. Please ask the Information Desk or a staff member for help.';

        return;
    }

    const mins = Math.max(
        1,
        Math.ceil(route.totalDistance_m / speed / 60)
    );

    $('title').textContent = S.done
        ? `You have reached ${room.name}`
        : `Go to ${room.name}`;

    $('meta').innerHTML = `
        <span>About ${Math.round(route.totalDistance_m)} m</span>
        <span>About ${mins} min walk</span>
    `;

    S.lines = [
        `Start at ${nodes.get(S.start).name}.`,
        ...compass(route)
    ];

    $('steps').innerHTML = S.lines.map(t =>
        `<li>${t}</li>`
    ).join('');

    const st = status(room.id);

    if (st && !S.done) {
        $('meta').insertAdjacentHTML(
            'beforeend',
            `<span class="tag ${st.open ? 'open' : 'closed'}">${st.label}</span>`
        );
    }

    renderRisk(route, room, emergency);

    S.intro =
        `Going to ${room.name}. About ${Math.round(route.totalDistance_m)} metres, about ${mins} minutes.` +
        (S.risk ? ` Route risk score ${S.risk.score} out of 100, ${S.risk.band.label}.` : '') +
        (st && !st.open ? ` Note: ${st.label}.` : '');

    voiceReset();

    $('arrived').textContent =
        S.idx < S.stops.length - 1
            ? `I have arrived. Next: ${rooms.get(S.stops[S.idx + 1]).name}`
            : 'I have arrived';

    $('arrived').hidden = S.done;

    drawMap(route, emergency ? '#C8202F' : '#1F5FBF');

    if (session.visitType === 'secondary' &&
        S.idx === 0 &&
        S.stops[0] === 'REC_DESK') {

        $('stepper').textContent += session.referredBy
            ? `. Show your referral from ${session.referredBy}`
            : '. Show your referral letter at the desk';
    }
}


// ========================================
// VOICE GUIDANCE
// ========================================

const V = { on: false, i: -1, mic: false };

const say = (t, cb) =>
    speak(t, { lang: 'en-IN', onend: cb });


function mark() {
    document.querySelectorAll('#steps li').forEach((li, k) =>
        li.classList.toggle('speaking', k === V.i)
    );
}


function voiceStep(i) {

    if (!S.lines.length) return;

    V.i = Math.max(0, Math.min(i, S.lines.length - 1));

    mark();

    const last = V.i === S.lines.length - 1;

    say(
        `Step ${V.i + 1} of ${S.lines.length}. ${S.lines[V.i]}` +
        (last ? ' Say arrived when you get there.' : ' Say next when ready.')
    );
}


function voiceReset() {
    V.i = -1;
    mark();

    if (V.on) {
        say(S.intro, () => voiceStep(0));
    }
}


function command(c) {

    if (c === 'next') {
        voiceStep(V.i + 1);

    } else if (c === 'back') {
        voiceStep(V.i - 1);

    } else if (c === 'repeat') {
        voiceStep(Math.max(V.i, 0));

    } else if (c === 'arrived') {
        $('arrived').hidden
            ? say('You have already arrived.')
            : $('arrived').click();

    } else if (c === 'emergency') {
        say('Taking you to the emergency department.');
        $('sos').click();

    } else if (c === 'stop') {
        voiceStop();
    }
}


function voiceStop() {

    V.on = false;

    stopSpeaking();
    stopListening();

    V.mic = false;
    V.i = -1;

    mark();

    ['vPrev', 'vRepeat', 'vNext', 'vMic'].forEach(id =>
        $(id).hidden = true
    );

    $('vStart').textContent = 'Read directions aloud';
    $('vStatus').textContent = '';
}


if (canSpeak) {

    $('voice').hidden = false;

    $('vStart').onclick = () => {

        if (V.on) return voiceStop();

        V.on = true;

        ['vPrev', 'vRepeat', 'vNext'].forEach(id =>
            $(id).hidden = false
        );

        $('vMic').hidden = !canListen;

        $('vStart').textContent = 'Stop voice';

        say(S.intro, () => voiceStep(0));
    };

    $('vNext').onclick = () => command('next');
    $('vPrev').onclick = () => command('back');
    $('vRepeat').onclick = () => command('repeat');

    $('vMic').onclick = () => {

        V.mic = !V.mic;

        if (V.mic) {
            V.mic = startListening(command, {
                onState: (t) => {
                    $('vStatus').textContent = t;
                }
            });
        } else {
            stopListening();
        }

        $('vMic').textContent =
            `Voice commands: ${V.mic ? 'on' : 'off'}`;
    };
}


render();


// ========================================
// FLOATING CHAT
// ========================================

function chatRoute(id) {

    if (!rooms.has(id) || id === S.stops[S.idx]) return;

    if (S.stops[0] === 'REC_DESK' &&
        S.idx === 0 &&
        !S.done) {

        S.stops = ['REC_DESK', id];

    } else {

        if (S.done) {
            S.start = rooms.get(
                S.stops[S.stops.length - 1]
            ).destination_node;
        }

        S.stops = [id];
        S.idx = 0;
    }

    S.done = false;

    render();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}


initChat({
    rooms: [...rooms.values()],
    onRoute: chatRoute,
    onEmergency: () => $('sos').click()
});