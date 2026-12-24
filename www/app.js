/* ═══════════════════════════════════════════════════════════════════════
 * N1MM Rotor Server — Web UI  (app.js)
 * ═══════════════════════════════════════════════════════════════════════ */
'use strict';

/* ─── SVG icons (cross-browser safe) ────────────────────────────────── */
const ICO_STOP     = `<svg viewBox="0 0 18 18" width="14" height="14" fill="currentColor"><rect x="3" y="3" width="12" height="12" rx="2"/></svg>`;
const ICO_POWER    = `<svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 2v6"/><path d="M5.5 4.2A6 6 0 1 0 12.5 4.2"/></svg>`;
const ICO_TRASH    = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><polyline points="3,5 15,5"/><path d="M7 5V3h4v2"/><path d="M5 5l1 10h6l1-10"/></svg>`;
const ICO_LOCK     = `<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="8" width="10" height="8" rx="1.5"/><path d="M6 8V6a3 3 0 0 1 6 0v2"/></svg>`;
const ICO_UNLOCK   = `<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="8" width="10" height="8" rx="1.5"/><path d="M6 8V6a3 3 0 0 1 6 0"/></svg>`;
const ICO_LOGIN    = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 3H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/><polyline points="11,5 15,9 11,13"/><line x1="15" y1="9" x2="6" y2="9"/></svg>`;
const ICO_LOGOUT   = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M11 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3"/><polyline points="7,13 3,9 7,5"/><line x1="3" y1="9" x2="12" y2="9"/></svg>`;
const ICO_REBOOT   = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M13.5 4.5A7 7 0 1 1 5 5.5"/><polyline points="5,2 5,6 9,6"/></svg>`;
const ICO_SHUTDOWN = ICO_POWER;
const ICO_RESTART  = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4.5 13.5A7 7 0 1 0 13 12.5"/><polyline points="13,16 13,12 9,12"/></svg>`;
const ICO_USER     = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="5.8" r="3"/><path d="M3.2 15.5a5.8 5.8 0 0 1 11.6 0"/></svg>`;
const ICO_GEAR     = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const ICO_CLOSE    = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="3" x2="15" y2="15"/><line x1="15" y1="3" x2="3" y2="15"/></svg>`;
const ICO_EXPAND   = `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="11,3 15,3 15,7"/><line x1="15" y1="3" x2="10.5" y2="7.5"/><polyline points="7,15 3,15 3,11"/><line x1="3" y1="15" x2="7.5" y2="10.5"/></svg>`;
const ICO_WARN     = `<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 2L1 16h16L9 2z"/><line x1="9" y1="8" x2="9" y2="11"/><circle cx="9" cy="13.5" r=".6" fill="currentColor" stroke="none"/></svg>`;
const ICO_STORM    = `<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><polyline points="11,2 7,9 10,9 7,16"/><path d="M4 6a5 5 0 0 0 0 6"/><path d="M14 6a5 5 0 0 1 0 6"/></svg>`;
const ICO_ANTENNA  = `<svg viewBox="0 0 18 18" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="9" y1="9" x2="9" y2="16"/><path d="M5 13a6 6 0 0 1 0-8"/><path d="M13 13a6 6 0 0 0 0-8"/><path d="M3 15a9 9 0 0 1 0-12"/><path d="M15 15a9 9 0 0 0 0-12"/><circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/></svg>`;
const ICO_CHART    = `<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="2,14 5,9 8,11 12,5 16,8"/><line x1="2" y1="16" x2="16" y2="16"/></svg>`;
const ICO_DOWNLOAD = `<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v9"/><polyline points="5,7.5 9,11.5 13,7.5"/><path d="M3 13v2h12v-2"/></svg>`;
const ICO_TERMINAL =`<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="14" height="12" rx="2"/><polyline points="5,7 7,9 5,11"/><line x1="9" y1="11" x2="13" y2="11"/></svg>`;
const ICO_STATUS = `<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="1.5,9.5 5,9.5 7,4 10.5,14 12.5,9.5 16.5,9.5"/></svg>`;
/* Day: sun with rays. Night: crescent moon. */
const ICO_SUN  = `<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
  <circle cx="9" cy="9" r="3.2"/>
  <line x1="9" y1="1.5" x2="9" y2="3.2"/><line x1="9" y1="14.8" x2="9" y2="16.5"/>
  <line x1="1.5" y1="9" x2="3.2" y2="9"/><line x1="14.8" y1="9" x2="16.5" y2="9"/>
  <line x1="3.4" y1="3.4" x2="4.6" y2="4.6"/><line x1="13.4" y1="13.4" x2="14.6" y2="14.6"/>
  <line x1="14.6" y1="3.4" x2="13.4" y2="4.6"/><line x1="4.6" y1="13.4" x2="3.4" y2="14.6"/>
</svg>`;
const ICO_MOON = `<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
  <path d="M13.5 11.5A6.5 6.5 0 0 1 6.5 4.5a6.5 6.5 0 1 0 7 7z"/>
  <circle cx="12" cy="4"  r=".5" fill="currentColor" stroke="none"/>
  <circle cx="15" cy="7"  r=".4" fill="currentColor" stroke="none"/>
  <circle cx="13" cy="8"  r=".3" fill="currentColor" stroke="none"/>
</svg>`;

/* ─── State ──────────────────────────────────────────────────────────── */
let state = { rotors: [], wind: null, hist: [] };

/* ─── Log system (server-side log file) ──────────────────────────────── */
const LOG_HARD_MAX = 20000;
const LOG_TYPES    = ['ROTOR','WIND','STORM','VOACAP','API','CONN','ERR'];
const LOG_COLORS   = { ROTOR:'#5b9bd5', WIND:'#4caf7d', STORM:'#e67e22', VOACAP:'#a678de',
                       API:'#b0b0b0',   CONN:'#777777', ERR:'#e05050' };

let logEntries      = [];
let logFilter       = new Set(LOG_TYPES);
let logPanelOpen    = false;
let logNewCount     = 0;
let logFetchedSince = 0;   /* ms timestamp of last successful fetch */
let logHistErr      = '';  /* last history fetch problem, shown in the line count */

/* Classify a server log line by content */
function logLineType(text) {
  if (/^VOACAP:/.test(text)) return 'VOACAP';
  if (/^Update:/.test(text)) return /failed/.test(text) ? 'ERR' : 'CONN';
  if (/GOTO|STOP|Bcast|stall|consecutive error|rotor.*reconnect/i.test(text)) return 'ROTOR';
  if (/[Ww]ind.*dir=|[Ww]ind.*bft|[Ww]ind.*fetch|Ecowitt|fallback/i.test(text))  return 'WIND';
  if (/[Ss]torm|correction/i.test(text))                                           return 'STORM';
  if (/WARNING|[Ee]rror|failed|Cannot|not found/i.test(text))                      return 'ERR';
  if (/start|Listening|reconnect|running|version/i.test(text))                     return 'CONN';
  return 'API';
}

/* Parse a raw log line: "[YYYY-MM-DD HH:MM:SS] text" */
function parseServerLogLine(raw) {
  const m = raw.match(/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s*(.*)/);
  const ts   = m ? new Date(m[1].replace(' ','T')).getTime() : Date.now();
  const text = m ? m[2] : raw;
  return { ts, type: logLineType(text), msg: text };
}

function logCutoff() { return Date.now() - 24 * 3600000; }

function logTrimOld() {
  const cutoff = logCutoff();
  let i = 0;
  while (i < logEntries.length && logEntries[i].ts < cutoff) i++;
  if (i > 0) logEntries.splice(0, i);
  if (logEntries.length > LOG_HARD_MAX)
    logEntries.splice(0, logEntries.length - LOG_HARD_MAX);
}

function logFiltered() { return logEntries.filter(e => logFilter.has(e.type)); }

/* Push one server log entry into the live panel (called from SSE handler) */
function logAppendLive(entry) {
  logEntries.push(entry);
  logTrimOld();
  updateLogBtnDot();
  if (!logPanelOpen) return;
  if (!logFilter.has(entry.type)) return;
  const body = document.getElementById('log-body');
  if (!body) return;
  const atBottom = logIsAtBottom(body);
  body.appendChild(makeLogLine(entry));
  updateLogCount();
  if (atBottom) {
    body.scrollTop = body.scrollHeight;
    logNewCount = 0;
  } else {
    logNewCount++;
    const badge = document.getElementById('log-new-badge');
    if (badge) { badge.textContent = `▼ ${logNewCount} new`; badge.style.display = ''; }
  }
}

/* Fetch last 24h from server and merge with in-memory entries.
   force=true skips the 30-second dedup cache. */
async function fetchLogHistory(force = false) {
  if (!force && logFetchedSince > 0 && (Date.now() - logFetchedSince) < 30000) {
    logTrimOld();
    return;
  }
  const sinceUnix = Math.floor(logCutoff() / 1000);
  let raw;
  try {
    const r = await fetch(`/api/log?since=${sinceUnix}`, { headers: authHeader() });
    if (!r.ok) { logHistErr = `history: HTTP ${r.status}`; console.warn('fetchLogHistory: HTTP', r.status); return; }
    raw = await r.json();
  } catch(e) { logHistErr = 'history: ' + e.message; console.warn('fetchLogHistory error:', e); return; }

  if (!Array.isArray(raw)) { logHistErr = 'history: bad response'; return; }
  logHistErr = '';
  const cutoff  = logCutoff();
  const fetched = raw.map(parseServerLogLine).filter(e => e.ts >= cutoff);

  /* Merge: keep in-memory entries that are newer than the newest fetched entry
     (those are live SSE entries that arrived after the file was read), then
     deduplicate by timestamp+msg to avoid duplicates. */
  const maxFetchedTs = fetched.length ? fetched[fetched.length - 1].ts : 0;
  const liveOnly     = logEntries.filter(e => e.ts > maxFetchedTs);

  /* Build merged set, dedup by ts+msg */
  const seen   = new Set(fetched.map(e => e.ts + '|' + e.msg));
  const merged = [...fetched];
  for (const e of liveOnly) {
    const key = e.ts + '|' + e.msg;
    if (!seen.has(key)) { seen.add(key); merged.push(e); }
  }
  merged.sort((a, b) => a.ts - b.ts);

  logEntries      = merged;
  logFetchedSince = Date.now();
  logTrimOld();
}

function logIsAtBottom(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight < 40;
}

function logScrollToBottom() {
  const body = document.getElementById('log-body');
  if (body) body.scrollTop = body.scrollHeight;
  logNewCount = 0;
  const badge = document.getElementById('log-new-badge');
  if (badge) badge.style.display = 'none';
}

function makeLogLine(entry) {
  const div = document.createElement('div');
  div.className = 'log-line';
  const d   = new Date(entry.ts);
  const pad = n => String(n).padStart(2, '0');
  /* Date in its own span — hidden on phones (time only) to save width */
  const date = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const col = LOG_COLORS[entry.type] || '#ccc';
  div.innerHTML =
    `<span class="log-ts"><span class="log-date">${date} </span>${time}</span>` +
    `<span class="log-type" style="color:${col}">[${entry.type}]</span>` +
    `<span class="log-msg">${logEsc(entry.msg)}</span>`;
  return div;
}

function logEsc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function renderLogView() {
  const body = document.getElementById('log-body');
  if (!body) return;
  body.innerHTML = '';
  logFiltered().forEach(e => body.appendChild(makeLogLine(e)));
  body.scrollTop = body.scrollHeight;
  updateLogCount();
}

function rebuildLogBody() { renderLogView(); }

function updateLogCount() {
  const el = document.getElementById('log-count');
  if (el) el.textContent = `${logFiltered().length} lines` + (logHistErr ? ` — ${logHistErr}` : '');
}

/* Logged in, or no auth configured at all (then everyone is admin) */
function isLoggedIn() {
  return (!authRequired && !controlRequired) || !!(viewToken || authToken);
}

/* Server log is only available after login (or when no auth is configured) */
function canSeeLog() { return isLoggedIn(); }

function updateLogBtnDot() {
  /* Show red dot when there are ERR entries from the server log */
  const hasErr = canSeeLog() && logEntries.some(e => e.type === 'ERR');
  const btn = document.getElementById('btn-log');
  if (btn) btn.classList.toggle('log-has-err', hasErr);
  /* Mirror on the mobile hamburger button (log button is hidden there) */
  const hb = document.getElementById('btn-hamburger');
  if (hb) hb.classList.toggle('log-has-err', hasErr);
}

function toggleLogPanel() {
  if (logPanelOpen) {
    const panel = document.getElementById('log-panel');
    if (panel) panel.remove();
    logPanelOpen = false;
    return;
  }
  if (!canSeeLog()) { showToast('Login required to view the server log'); return; }
  logPanelOpen = true;
  logNewCount  = 0;

  const panel = document.createElement('div');
  panel.id = 'log-panel';
  panel.className = 'log-panel';

  const chips = LOG_TYPES.map(t =>
    `<button class="log-chip${logFilter.has(t) ? ' active' : ''}" data-type="${t}" style="--chip-col:${LOG_COLORS[t]}">${t}</button>`
  ).join('');

  panel.innerHTML = `
    <div class="log-header" id="log-drag-handle">
      <span class="log-title">${ICO_TERMINAL} Server Log<span class="log-title-sub"> — last 24 hours</span></span>
      <div class="log-chips">
        ${chips}
        <button class="log-chip-all" title="Toggle all">ALL</button>
      </div>
      <button class="log-close" title="Close">×</button>
    </div>
    <div class="log-body" id="log-body"></div>
    <div class="log-footer">
      <button class="log-new-badge" id="log-new-badge" style="display:none">▼ 0 new</button>
      <span class="log-count" id="log-count"></span>
    </div>`;

  document.body.appendChild(panel);

  /* Size the panel: full-screen on phones, centered floating window elsewhere */
  const logMobile = window.innerWidth <= 600;
  if (logMobile) {
    panel.classList.add('log-mobile');
  } else {
    const pw = Math.min(940, Math.round(window.innerWidth  * 0.90));
    const ph = Math.min(620, Math.round(window.innerHeight * 0.82));
    panel.style.width  = pw + 'px';
    panel.style.height = ph + 'px';
    panel.style.left   = Math.round((window.innerWidth  - pw) / 2) + 'px';
    panel.style.top    = Math.round((window.innerHeight - ph) / 2) + 'px';
  }

  /* Filter chips */
  panel.querySelectorAll('.log-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.type;
      if (logFilter.has(t)) logFilter.delete(t); else logFilter.add(t);
      btn.classList.toggle('active', logFilter.has(t));
      renderLogView();
    });
  });
  panel.querySelector('.log-chip-all').addEventListener('click', () => {
    const allOn = LOG_TYPES.every(t => logFilter.has(t));
    if (allOn) logFilter.clear(); else LOG_TYPES.forEach(t => logFilter.add(t));
    panel.querySelectorAll('.log-chip').forEach(b =>
      b.classList.toggle('active', logFilter.has(b.dataset.type)));
    renderLogView();
  });

  panel.querySelector('.log-close').addEventListener('click', () => {
    panel.remove();
    logPanelOpen = false;
  });
  document.getElementById('log-new-badge').addEventListener('click', logScrollToBottom);

  /* Auto-scroll tracking */
  document.getElementById('log-body').addEventListener('scroll', () => {
    if (logIsAtBottom(document.getElementById('log-body'))) {
      logNewCount = 0;
      const badge = document.getElementById('log-new-badge');
      if (badge) badge.style.display = 'none';
    }
  });

  /* Draggable panel (pointless when full-screen on phones) */
  if (!logMobile)
    logMakeDraggable(panel, document.getElementById('log-drag-handle'));

  /* Show existing in-memory entries immediately */
  renderLogView();

  /* Fetch full 24h history from server and re-render when done */
  const count = document.getElementById('log-count');
  if (count) count.textContent = 'loading…';
  fetchLogHistory(true).then(() => { renderLogView(); });
}

/* ─── Status panel: live state of every part ─────────────────────────── */
let statusTimer = null;

function statusSpan(s) {
  s = Math.max(0, Math.round(s));
  if (s < 60)    return `${s} s`;
  if (s < 3600)  return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
  return `${Math.floor(s / 86400)} d ${Math.floor(s % 86400 / 3600)} h`;
}

/* Rows per section: [state, name, text]; state = ready | busy | error | '' (off) */
function statusSections(h, prop, upd) {
  const rotors = h.rotors.map(r => {
    const pos = `${Math.round(r.az)}°` + (r.moving ? `, turning to ${Math.round(r.target)}°` : '');
    if (r.online) return [r.moving ? 'busy' : 'ready', r.name, `online${r.simulate ? ' (simulated)' : ''}, ${pos}`];
    const why = !h.server.up  ? 'the rotor server is not running'
              : r.port === 0  ? 'the USB port is not found, check the cable'
              : 'no answer from the controller';
    return ['error', r.name, `offline: ${why}` + (r.age >= 0 ? `. Last seen ${statusSpan(r.age)} ago` : '')];
  });

  const w = h.weather, s = h.storm, m = h.mail, y = h.system;
  const src = (WIND_SRC_LABELS[w.source] || w.source).replace(/ \(.*/, '');
  const weather = !w.enabled   ? ['', 'Weather', 'off']
    : !h.server.up             ? ['error', 'Weather', 'unknown, the rotor server is not running']
    : w.age < 0                ? ['busy', 'Weather', `${src}: no data received yet`]
    : [w.stale ? 'error' : w.fallback ? 'busy' : 'ready', 'Weather',
       `${src}${w.fallback ? ' (backup source)' : ''}: ${w.bft} Bft from ${w.dir}°, ` +
       `${w.stale ? 'no new data for' : 'updated'} ${statusSpan(w.age)}${w.stale ? '' : ' ago'}`];
  const guarded = h.rotors.filter(r => r.storm).length;
  const storm = !s.on          ? ['', 'Storm protection', 'off']
    : !h.server.up             ? ['error', 'Storm protection', 'not working, the rotor server is not running']
    : !w.enabled               ? ['error', 'Storm protection', 'on, but the wind monitor is off']
    : !guarded                 ? ['error', 'Storm protection', 'on, but no rotor uses it']
    : s.correcting             ? ['busy', 'Storm protection', 'active: rotors are held in the wind']
    : ['ready', 'Storm protection', `on, acts from ${s.threshold} Bft, ${guarded} rotor${guarded > 1 ? 's' : ''}`];

  let voa = [['', 'VOACAP', 'status unknown']];
  if (prop) {
    const cls = { busy:'busy', ready:'ready', error:'error', queued:'busy' };
    voa = [prop.local ? [prop.up ? 'ready' : 'error', 'VOACAP server', prop.up ? 'running' : 'not running']
                      : ['', 'VOACAP server', 'external server'],
           ...(prop.enabled ? prop.bands.map(b => [cls[b.state], `Map ${b.band}`, propBandText(b)])
                            : [['', 'Maps', 'overlay is off']])];
  }

  const hot = y.temp >= 80, full = y.free_mb >= 0 && y.free_mb < 500;
  const system = [];
  if (y.temp > 0)      system.push([hot ? 'error' : 'ready', 'Temperature', `${y.temp.toFixed(0)} °C${hot ? ', too hot' : ''}`]);
  if (y.load >= 0)     system.push([y.load > 2 * y.cores ? 'busy' : 'ready', 'Processor', `load ${y.load.toFixed(2)} on ${y.cores} cores`]);
  if (y.free_mb >= 0)  system.push([full ? 'error' : 'ready', 'Storage', `${(y.free_mb / 1024).toFixed(1)} GB free`]);
  if (y.uptime >= 0)   system.push(['ready', 'Running for', statusSpan(y.uptime)]);

  return [
    ['Rotors', rotors.length ? rotors : [['', 'Rotors', 'none configured']]],
    ['Services', [
      [h.server.up ? 'ready' : 'error', 'Rotor server',
       (h.server.up ? 'running' : 'not running') + (h.server.secs >= 0 ? ` for ${statusSpan(h.server.secs)}` : '')],
      ['ready', 'Web interface', `running, version ${h.version}`],
      weather, storm,
      m.enabled ? ['ready', 'E-mail', `on, via ${m.host || 'no server filled in'}`] : ['', 'E-mail', 'off'],
      !upd ? ['', 'Updates', 'status unknown']
           : upd.available ? ['busy', 'Updates', `version ${upd.newest} is available`]
           : upd.checked   ? ['ready', 'Updates', 'up to date'] : ['', 'Updates', 'not checked yet']]],
    ['Propagation', voa],
    ['System', system],
  ].filter(x => x[1].length);
}

async function statusPoll() {
  clearTimeout(statusTimer);
  const body = document.getElementById('status-body');
  if (!body) return;
  if (!canSeeLog()) { document.getElementById('status-panel').remove(); return; }
  const load = async p => {
    try {
      const r = await fetch(p, { headers: authHeader(), signal: AbortSignal.timeout(8000) });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  };
  const [h, prop, upd] = await Promise.all(['/api/health', '/api/prop/status', '/api/update'].map(load));
  if (!body.isConnected) return;
  const state = document.getElementById('status-time');
  if (h) {
    const sections = statusSections(h, prop, upd);
    const bad = sections.flatMap(x => x[1]).filter(r => r[0] === 'error').length;
    body.innerHTML = sections.map(([title, rows]) => `<section><h4>${title}</h4>` + rows.map(([c, name, text]) =>
      `<div class="st-row"><span class="prop-state ${c}"></span><b>${escHtml(name)}</b><span>${escHtml(text)}</span></div>`
      ).join('') + '</section>').join('');
    body.classList.remove('st-old');
    state.textContent = (bad ? `${bad} problem${bad > 1 ? 's' : ''}` : 'No problems') +
                        ` · updated ${new Date().toLocaleTimeString()}`;
  } else {
    body.classList.add('st-old');
    state.textContent = 'The web interface does not respond. Trying again…';
  }
  statusTimer = setTimeout(statusPoll, 2000);
}

function toggleStatusPanel() {
  const open = document.getElementById('status-panel');
  if (open) { open.remove(); clearTimeout(statusTimer); return; }
  if (!canSeeLog()) { showToast('Login required to view the status'); return; }
  const panel = document.createElement('div');
  panel.id = 'status-panel';
  panel.className = 'log-panel status-panel';
  panel.innerHTML = `
    <div class="log-header" id="status-drag-handle">
      <span class="log-title" style="flex:1">${ICO_STATUS} Status</span>
      <button class="st-log" title="Open the server log">${ICO_TERMINAL} Log</button>
      <button class="log-close" title="Close">×</button>
    </div>
    <div class="log-body" id="status-body"><p class="st-load">Loading…</p></div>
    <div class="log-footer"><span class="log-count" id="status-time"></span></div>`;
  document.body.appendChild(panel);
  if (window.innerWidth <= 600) panel.classList.add('log-mobile');
  else {
    const pw = Math.min(620, Math.round(window.innerWidth * 0.90));
    const ph = Math.min(680, Math.round(window.innerHeight * 0.85));
    panel.style.width  = pw + 'px';
    panel.style.height = ph + 'px';
    panel.style.left   = Math.round((window.innerWidth  - pw) / 2) + 'px';
    panel.style.top    = Math.round((window.innerHeight - ph) / 2) + 'px';
    logMakeDraggable(panel, document.getElementById('status-drag-handle'));
  }
  panel.querySelector('.log-close').addEventListener('click', toggleStatusPanel);
  /* The log opens on top; closing it shows the status again */
  panel.querySelector('.st-log').addEventListener('click', () => {
    if (logPanelOpen) document.body.appendChild(document.getElementById('log-panel'));
    else toggleLogPanel();
  });
  statusPoll();
}

/* Login state lives in sessionStorage (this tab) or, with "Remember me",
 * in localStorage (survives closing the browser). */
let authToken       = sessionStorage.getItem('auth_token')
                   || localStorage.getItem('auth_token') || '';
let authRequired    = false;
let controlRequired = false;

/* ─── Log panel drag ─────────────────────────────────────────────────── */
function logMakeDraggable(panel, handle) {
  /* Start dragging: switch from bottom-anchored to top-anchored */
  let dragging = false, ox = 0, oy = 0;
  handle.style.cursor = 'grab';
  handle.addEventListener('mousedown', e => {
    if (e.target.tagName === 'BUTTON') return; /* don't drag on buttons */
    const rect = panel.getBoundingClientRect();
    /* Convert to top/left fixed positioning */
    panel.style.bottom = '';
    panel.style.right  = '';
    panel.style.top    = rect.top  + 'px';
    panel.style.left   = rect.left + 'px';
    ox = e.clientX - rect.left;
    oy = e.clientY - rect.top;
    dragging = true;
    handle.style.cursor = 'grabbing';
    e.preventDefault();
  });
  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    panel.style.left = Math.max(0, e.clientX - ox) + 'px';
    panel.style.top  = Math.max(0, e.clientY - oy) + 'px';
  });
  document.addEventListener('mouseup', () => {
    dragging = false;
    handle.style.cursor = 'grab';
  });
}

/* ─── Compass size ───────────────────────────────────────────────────── */
const CW = 180;

/* ─── Map: default direction-line length when a rotor has none configured ── */
const MAP_DEFAULT_LINE_LEN_M = 15;

/* ─── Map: categorical palette, one hue per rotor (fixed order, not cycled by rank) ── */
const MAP_PALETTE = [
  { light: '#2a78d6', dark: '#3987e5' }, /* blue    */
  { light: '#1baf7a', dark: '#199e70' }, /* aqua    */
  { light: '#eda100', dark: '#c98500' }, /* yellow  */
  { light: '#008300', dark: '#008300' }, /* green   */
  { light: '#4a3aa7', dark: '#9085e9' }, /* violet  */
  { light: '#e34948', dark: '#e66767' }, /* red     */
  { light: '#e87ba4', dark: '#d55181' }, /* magenta */
  { light: '#eb6834', dark: '#d95926' }, /* orange  */
];
function mapColor(idx, dark) { return MAP_PALETTE[idx % MAP_PALETTE.length][dark ? 'dark' : 'light']; }
function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}

/* ─── Tab switching ──────────────────────────────────────────────────── */
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'meteo') renderMeteo();
    if (btn.dataset.tab === 'map') setMapView(mapView);
  });
});

function activeTab() {
  const btn = document.querySelector('.tab.active');
  return btn ? btn.dataset.tab : null;
}

window.addEventListener('resize', () => {
  if (activeTab() === 'rotors') { renderRotors(); return; }
  if (activeTab() !== 'map') return;
  if (mapView === 'satellite' && leafletMap) leafletMap.invalidateSize();
  renderActiveMap();
});

/* ─── Connection status — colours the ⏻ menu button ─────────────────── */
function setConnected(ok) {
  /* Also colour the mobile hamburger (⏻ button is hidden on phones) */
  for (const id of ['btn-power', 'btn-hamburger']) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.classList.toggle('conn-ok',  ok);
    btn.classList.toggle('conn-err', !ok);
    btn.title = ok ? 'Connected' : 'Disconnected';
  }
}

/* ─── SSE ────────────────────────────────────────────────────────────── */
/* The server only streams log lines to SSE clients that connected with a
 * valid token, so the stream is reopened when the login state changes. */
let sseSrc = null;
let sseTok = '';
function connectSSE() {
  const tok = authToken || viewToken;
  const url = tok ? '/api/events?token=' + encodeURIComponent(tok) : '/api/events';
  const es = new EventSource(url);
  sseSrc = es; sseTok = tok;
  es.onopen = () => setConnected(true);
  es.addEventListener('rotors', e => {
    state.rotors = JSON.parse(e.data);
    renderRotors();
    if (activeTab() === 'map') renderActiveMap();
    setConnected(true);
  });
  es.addEventListener('wind', e => {
    state.wind = JSON.parse(e.data);
    renderMeteoCards();
    renderWindRose();
    setConnected(true);
  });
  es.addEventListener('hist', e => {
    state.hist = JSON.parse(e.data);
    /* hist is used by renderHistGraph() for the theme-redraw; no inline canvas to update */
  });
  es.addEventListener('log', e => {
    const data = JSON.parse(e.data);
    const entry = parseServerLogLine(data.line || '');
    if (entry.ts >= logCutoff()) logAppendLive(entry);
  });
  es.onerror = () => {
    setConnected(false);
    es.close();
    if (sseSrc === es) setTimeout(connectSSE, 3000);
  };
}

function reconnectSSEIfTokenChanged() {
  if (!sseSrc || (authToken || viewToken) === sseTok) return;
  const old = sseSrc; sseSrc = null;
  old.close();
  connectSSE();
}

/* ─── Auth ───────────────────────────────────────────────────────────── */
let viewToken = sessionStorage.getItem('view_token') || localStorage.getItem('view_token') || '';
let userName  = sessionStorage.getItem('user_name')  || localStorage.getItem('user_name')  || '';

/* Remove login state from both storages (logout / session expired) */
function clearAuthStorage() {
  for (const s of [sessionStorage, localStorage])
    for (const k of ['auth_token', 'view_token', 'user_role', 'user_name'])
      s.removeItem(k);
}

/* Role of the current login: 0=user 1=manager 2=admin, -1=not logged in */
const ROLE_NAMES = ['User', 'Manager', 'Admin'];
let userRole = parseInt(sessionStorage.getItem('user_role')
                     || localStorage.getItem('user_role') || 'x');
if (isNaN(userRole))
  userRole = authToken ? 2 : (viewToken ? 0 : -1);   /* pre-2.14 stored session */

/* Effective role: everyone is admin when no authentication is configured */
function roleLevel() {
  if (!authRequired && !controlRequired) return 2;
  return userRole;
}

async function fetchStatus() {
  try {
    const r = await fetch('/api/status');
    const d = await r.json();
    authRequired    = d.auth_required    || false;
    controlRequired = d.control_required || false;
    if (d.version) {
      const info = document.getElementById('header-info');
      if (info) info.textContent = 'v' + d.version + ' · ' + (d.author || 'PA5DJ');
    }
    updateLogoutBtn();                  /* auth flags may have changed → log button */
    return true;
  } catch(e) { return false; }
}


/* showLogin(callback, reason, adminOnly, roleToast)
 * adminOnly=true  → control-password login is rejected with an error message.
 * roleToast=true  → after successful login show a toast: "Logged in as Admin/Controller" */
function showLogin(callback, reason, adminOnly, roleToast) {
  const dlg = document.getElementById('dlg-login');
  dlg.style.display = 'flex';
  /* Show reason above input if provided */
  let reasonEl = dlg.querySelector('.login-reason');
  if (!reasonEl) {
    reasonEl = document.createElement('div');
    reasonEl.className = 'login-reason';
    reasonEl.style.cssText = 'font-size:12px;color:var(--orange);margin-bottom:8px;display:none';
    dlg.querySelector('.dlg').insertBefore(reasonEl, dlg.querySelector('input'));
  }
  if (reason) { reasonEl.textContent = reason; reasonEl.style.display = ''; }
  else        { reasonEl.style.display = 'none'; }
  document.getElementById('pw-error').textContent = '';
  document.getElementById('pw-input').value = '';
  document.getElementById('pw-input').focus();
  document.getElementById('btn-login-cancel').onclick = () => { dlg.style.display = 'none'; };
  document.getElementById('btn-login-ok').onclick = async () => {
    const uname = (document.getElementById('user-input') || {value:''}).value.trim();
    const pw = document.getElementById('pw-input').value;
    const remember = !!(document.getElementById('pw-remember') || {}).checked;
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({username: uname, password: pw, remember: remember ? 1 : 0})
    });
    if (r.ok) {
      const d = await r.json();
      /* "Remember me" → localStorage (survives browser restart; the server
       * gives the token a 30-day TTL), otherwise sessionStorage (this tab) */
      clearAuthStorage();
      const store = remember ? localStorage : sessionStorage;
      userRole = (typeof d.role === 'number') ? d.role : (d.operator ? 2 : 0);
      store.setItem('user_role', String(userRole));
      userName = uname;
      store.setItem('user_name', userName);
      /* Always store viewToken (control access) */
      viewToken = d.token;
      store.setItem('view_token', viewToken);
      /* Admin role also stores authToken (settings access) */
      if (userRole >= 2) {
        authToken = d.token;
        store.setItem('auth_token', authToken);
      }
      /* If admin-only action but a lower role logged in → block */
      if (adminOnly && userRole < 2) {
        document.getElementById('pw-error').textContent = 'Admin account required';
        document.getElementById('pw-input').value = '';
        document.getElementById('pw-input').focus();
        return;
      }
      dlg.style.display = 'none';
      updateLogoutBtn();
      /* Temporary password (new account / reset): force a password change */
      if (d.must_change) {
        showChangePassword(true, () => {
          if (roleToast) showToast('Logged in as ' + (ROLE_NAMES[userRole] || 'User'));
          if (callback) callback();
        });
        return;
      }
      if (roleToast) showToast('Logged in as ' + (ROLE_NAMES[userRole] || 'User'));
      if (callback) callback();
    } else {
      document.getElementById('pw-error').textContent = 'Wrong credentials';
      document.getElementById('pw-input').select();
    }
  };
  /* Forgot password: mails a new temporary password to the account's e-mail */
  const forgot = document.getElementById('pw-forgot');
  if (forgot) forgot.onclick = async (e) => {
    e.preventDefault();
    const u = (document.getElementById('user-input') || {value:''}).value.trim()
              || prompt('Username:');
    if (!u) return;
    await fetch('/api/forgot-password', { method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({username: u}) });
    showToast('If the account exists and has an e-mail address, a reset mail was sent');
  };
  document.getElementById('pw-input').onkeydown = e => {
    if (e.key === 'Enter') document.getElementById('btn-login-ok').click();
  };
}

/* Colour the account button and set its tooltip to the login state */
function updateLogoutBtn() {
  const btn = document.getElementById('btn-account');
  if (!btn) return;
  const loggedIn = !!(viewToken || authToken);
  btn.classList.toggle('logged-in', loggedIn);
  btn.title = loggedIn
    ? (userName ? `${userName} (${ROLE_NAMES[userRole] || 'User'})` : 'Account')
    : 'Login';
  /* Server log button only when logged in; close an open panel otherwise */
  const logBtn = document.getElementById('btn-log');
  if (logBtn) logBtn.style.display = canSeeLog() ? '' : 'none';
  const stBtn = document.getElementById('btn-status');
  if (stBtn) stBtn.style.display = canSeeLog() ? '' : 'none';
  /* Settings cog only for roles that can open settings (manager/admin) */
  const setBtn = document.getElementById('btn-settings');
  if (setBtn) setBtn.style.display = roleLevel() >= 1 ? '' : 'none';
  if (!canSeeLog() && logPanelOpen) toggleLogPanel();
  if (!canSeeLog() && document.getElementById('status-panel')) toggleStatusPanel();
  /* Rotor card gears + Stop buttons only after login (CSS body.logged-out) */
  document.body.classList.toggle('logged-out', !isLoggedIn());
  updateLogBtnDot();
  updateUpdateBtn();
  reconnectSSEIfTokenChanged();
}

/* Change-own-password dialog. forced=true (temporary password at login)
 * hides the cancel button. */
function showChangePassword(forced, onDone) {
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.style.zIndex = '450';
  dlg.innerHTML = `
    <div class="dlg">
      <h3>Set a new password</h3>
      ${forced ? `<p style="font-size:13px;color:var(--text2);margin-bottom:12px">
        You logged in with a temporary password — choose your own to continue.</p>` : ''}
      <input id="cp-pw" type="password" placeholder="New password" autocomplete="new-password">
      <div style="height:8px"></div>
      <input id="cp-pw2" type="password" placeholder="Repeat password" autocomplete="new-password">
      <div class="pw-error" id="cp-error"></div>
      <div class="dlg-btns">
        ${forced ? '' : '<button class="btn btn-cancel" id="cp-cancel">Cancel</button>'}
        <button class="btn" id="cp-save">Save password</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('#cp-cancel')?.addEventListener('click', () => dlg.remove());
  dlg.querySelector('#cp-save').addEventListener('click', async () => {
    const pw  = dlg.querySelector('#cp-pw').value;
    const pw2 = dlg.querySelector('#cp-pw2').value;
    const err = dlg.querySelector('#cp-error');
    if (pw.length < 4) { err.textContent = 'Password too short (min. 4)'; return; }
    if (pw !== pw2)    { err.textContent = 'Passwords do not match'; return; }
    const r = await fetch('/api/change-password', { method: 'POST',
      headers: {'Content-Type':'application/json', ...authHeader()},
      body: JSON.stringify({password: pw}) });
    if (r.ok) {
      dlg.remove();
      showToast('Password changed');
      if (onDone) onDone();
    } else {
      err.textContent = 'Could not change password (' + r.status + ')';
    }
  });
}

async function sendGoto(name, az) {
  const r = await fetch('/api/goto', {
    method: 'POST',
    headers: {'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify({rotor: name, az: az})
  });
  if (r.status === 401) { showToast('Please login first', true); return false; }
  if (r.status === 403) { showToast('Storm mode active — rotor control disabled', true); return false; }
  return r.ok;
}

async function sendStop(name) {
  const r = await fetch('/api/stop', {
    method: 'POST',
    headers: {'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify({rotor: name})
  });
  if (r.status === 401) { showToast('Please login first', true); return false; }
  if (r.status === 403) { showToast('Storm mode active — rotor control disabled', true); return false; }
  return r.ok;
}

async function sendStormForce() {
  const r = await fetch('/api/storm', {
    method: 'POST',
    headers: {'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify({force: 1})
  });
  if (r.status === 401) showToast('Please login first', true);
}

async function sendStorm(on) {
  const r = await fetch('/api/storm', {
    method: 'POST',
    headers: {'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify({on: on ? 1 : 0})
  });
  if (r.status === 401) showToast('Please login first', true);
}

/* ─── Compass drawing ────────────────────────────────────────────────── */
function drawCompass(canvas, currentAz, targetAz, hasData, isMulti, offset, propDisc, hideValues) {
  const ctx  = canvas.getContext('2d');
  /* Draw in logical CW×CW coordinates, scaled up for larger canvases
   * (e.g. the fullscreen rotor view) so text and needles scale along. */
  const scl  = canvas.width / CW;
  ctx.setTransform(scl, 0, 0, scl, 0, 0);
  const W    = CW, H = CW;
  const cx   = W/2, cy = H/2;
  const r    = W/2 - 6;
  const dark = !isLight();
  ctx.clearRect(0,0,W,H);

  /* ── Background circle (tinted dial face + solid rim for contrast) ── */
  ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2);
  ctx.fillStyle = dark ? '#2d3340' : '#e2e9f4';
  ctx.fill();
  ctx.strokeStyle = dark ? '#7d8699' : '#8ba1c0';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (!hasData) {
    /* Still draw target line if we have a pending target */
    if (!isMulti && targetAz >= 0) {
      const tr = (targetAz-90)*Math.PI/180;
      ctx.strokeStyle='rgba(52,152,219,.5)'; ctx.lineWidth=1.5;
      ctx.setLineDash([5,4]);
      ctx.beginPath(); ctx.moveTo(cx,cy);
      ctx.lineTo(cx+(r-8)*Math.cos(tr), cy+(r-8)*Math.sin(tr));
      ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.25)';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='bold 13px sans-serif';
    ctx.fillText('NO DATA', cx, cy);
    return;
  }

  /* ── VOACAP propagation overlay (azimuthal disc, antipode at rim) ── */
  if (propDisc) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = dark ? 0.72 : 0.78;
    ctx.drawImage(propDisc, cx - r, cy - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ── Tick marks ── */
  for (let deg=0; deg<360; deg+=10) {
    const rad   = (deg-90)*Math.PI/180;
    const major = deg%90===0, mid = deg%30===0;
    const len   = major ? 12 : mid ? 8 : 4;
    ctx.strokeStyle = major
      ? (dark ? 'rgba(255,255,255,.90)' : 'rgba(20,35,60,.80)')
      : mid
        ? (dark ? 'rgba(255,255,255,.50)' : 'rgba(20,35,60,.48)')
        : (dark ? 'rgba(255,255,255,.26)' : 'rgba(20,35,60,.28)');
    ctx.lineWidth = major ? 2 : mid ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(cx + r*Math.cos(rad),       cy + r*Math.sin(rad));
    ctx.lineTo(cx + (r-len)*Math.cos(rad), cy + (r-len)*Math.sin(rad));
    ctx.stroke();
  }

  /* ── Cardinal labels ── */
  const cardinals = {0:'N', 90:'E', 180:'S', 270:'W'};
  const labelR = r - 18;
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 12px sans-serif';
  for (const [deg, lbl] of Object.entries(cardinals)) {
    const rad = (deg-90)*Math.PI/180;
    ctx.fillStyle = lbl==='N' ? '#e05050'
                  : (dark ? 'rgba(255,255,255,.92)' : 'rgba(20,35,60,.85)');
    ctx.fillText(lbl, cx + labelR*Math.cos(rad), cy + labelR*Math.sin(rad));
  }

  /* ── Target line (dashed blue) ── */
  if (targetAz >= 0) {
    const tr = (targetAz-90)*Math.PI/180;
    const tx = cx + (r-8)*Math.cos(tr), ty = cy + (r-8)*Math.sin(tr);
    /* Thin dark halo (shadow) so the line stays visible on the coloured
     * overlay without losing its dashes */
    if (propDisc) { ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 2.5; }
    ctx.strokeStyle = dark ? '#5b9bd5' : '#2980b9'; ctx.lineWidth = 2;
    ctx.setLineDash([5,4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  }

  /* ── Current azimuth needle (orange) ──
   * One closed outline (shaft + arrowhead), filled orange and stroked white,
   * so nothing pokes through the tip and it stands out on any overlay */
  if (!isMulti) {
    const L  = r - 8;      /* tip distance from the centre */
    const hl = 16;         /* arrowhead length */
    const hw = 7.5;        /* arrowhead half-width */
    const sw = 2.2;        /* shaft half-width */
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((currentAz-90)*Math.PI/180);
    ctx.beginPath();
    ctx.moveTo(0, -sw);
    ctx.lineTo(L-hl, -sw);
    ctx.lineTo(L-hl, -hw);
    ctx.lineTo(L, 0);
    ctx.lineTo(L-hl, hw);
    ctx.lineTo(L-hl, sw);
    ctx.lineTo(0, sw);
    ctx.arc(0, 0, sw, Math.PI/2, Math.PI*1.5);   /* rounded tail at the hub */
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#e67e22';
    ctx.fill();
    ctx.restore();
  }

  /* ── Centre dot ── */
  ctx.fillStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.arc(cx,cy,4,0,Math.PI*2); ctx.fill();

  /* ── Multi: show target azimuth label in lower half ── */
  if (isMulti && targetAz >= 0) {
    const bg = dark ? 'rgba(0,0,0,.58)' : 'rgba(255,255,255,.90)';
    const yTgt = cy + r * 0.36;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(cx - 36, yTgt - 10, 72, 20, 5); ctx.fill();
    ctx.fillStyle = '#2980b9';
    ctx.font = '13px sans-serif';
    ctx.fillText(targetAz.toFixed(1) + '°', cx, yTgt);
  }

  /* ── Azimuth values: current above centre dot, target+offset below ──
   * (hideValues: the fullscreen view prints these outside the rose and
   * keeps the rose itself clean — needles only) */
  if (!isMulti && !hideValues) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const bg = dark ? 'rgba(0,0,0,.58)' : 'rgba(255,255,255,.90)';

    /* ── Current heading: between centre dot and N (upper half) ── */
    const yAz = cy - r * 0.36;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(cx - 36, yAz - 10, 72, 20, 5); ctx.fill();
    ctx.fillStyle = '#e67e22';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(currentAz.toFixed(1) + '°', cx, yAz);

    /* ── Target + offset: between centre dot and S (lower half) ── */
    if (!isMulti && (targetAz >= 0 || (offset && offset !== 0))) {
      const hasOffset = offset && offset !== 0;
      const yTgt = cy + r * 0.36;
      const yOff = yTgt + 14;
      const boxH = hasOffset ? 34 : 20;
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(cx - 38, yTgt - 10, 76, boxH, 5); ctx.fill();
      if (targetAz >= 0) {
        ctx.fillStyle = '#2980b9';
        ctx.font = '13px sans-serif';
        ctx.fillText(targetAz.toFixed(1) + '°', cx, yTgt);
      }
      if (hasOffset) {
        ctx.fillStyle = dark ? 'rgba(255,255,255,.50)' : 'rgba(0,0,0,.42)';
        ctx.font = '10px sans-serif';
        ctx.fillText('Offset: ' + (offset > 0 ? '+' : '') + offset + '°', cx, yOff);
      }
    }
  }
}

/* ─── Rotor cards ────────────────────────────────────────────────────── */
const rotorGrid = document.getElementById('rotor-grid');
const noRotors  = document.getElementById('no-rotors');

let multiTargetAz = -1;

function buildMultiCard() {
  const card = document.createElement('div');
  card.className = 'card multi-card';
  card.id = 'rcard-multi';
  card.innerHTML = `
    <div class="card-title">
      <span class="rcard-name">Multi Control</span>
      <div class="card-actions">
        <span class="badge" style="background:var(--orange);color:#fff;font-size:10px;padding:2px 6px">ALL</span>
      </div>
    </div>
    <div class="compass-wrap"><canvas class="compass" id="multi-canvas" width="${CW}" height="${CW}"></canvas></div>
    <div style="text-align:center;font-size:11px;color:var(--orange);margin-top:2px;height:16px;overflow:hidden">&#9888; Click sends GOTO to all rotors</div>
    <button class="btn-stop">${ICO_STOP} Stop all</button>`;
  const cvs = card.querySelector('canvas');
  cvs.addEventListener('click', e => onMultiCompassClick(e, cvs));
  cvs.addEventListener('dblclick', e => onMultiCompassDblClick(e, cvs));
  card.querySelector('.btn-stop').addEventListener('click', () => {
    requireControlAuth(() => {
      for (const r of state.rotors) sendStop(r.name);
      showToast('All rotors: Stop');
    });
  });
  return card;
}

function onMultiCompassClick(e, canvas) {
  const az = azFromClick(e, canvas);
  if (az === null) return;
  clearTimeout(clickTimers['__multi__']);
  clickTimers['__multi__'] = setTimeout(() => {
    delete clickTimers['__multi__'];
    requireControlAuth(() => {
      const dlg = document.getElementById('dlg-goto');
      document.getElementById('goto-rotor-name').textContent = 'ALL rotors';
      document.getElementById('goto-az').value = Math.round(az);
      dlg.style.display = 'flex';
      document.getElementById('btn-goto-cancel').onclick = () => dlg.style.display = 'none';
      document.getElementById('btn-goto-ok').onclick = () => {
        const goAz = parseFloat(document.getElementById('goto-az').value);
        if (isNaN(goAz)) return;
        dlg.style.display = 'none';
        multiTargetAz = goAz;
        for (const r of state.rotors) sendGoto(r.name, goAz);
        showToast('All rotors → ' + goAz + '°');
        updateMultiCanvas();
      };
    });
  }, 250);
}

function onMultiCompassDblClick(e, canvas) {
  e.preventDefault();
  clearTimeout(clickTimers['__multi__']);
  delete clickTimers['__multi__'];
  const az = azFromClick(e, canvas);
  if (az === null) return;
  requireControlAuth(async () => {
    multiTargetAz = az;
    const ok = await sendGoto(state.rotors[0]?.name, az);
    if (ok !== false) {
      for (const r of state.rotors.slice(1)) sendGoto(r.name, az);
      showToast('All rotors → ' + az.toFixed(1) + '°');
      updateMultiCanvas();
    }
  });
}

/* Size a compass canvas to the full width of its card (sharp on hidpi).
 * drawCompass() renders in logical CW coordinates and scales up, so any
 * backing size works; azFromClick() uses the CSS size. */
function sizeCompassCanvas(cvs) {
  const wrap = cvs.parentElement;
  const cssW = wrap ? wrap.clientWidth : CW;
  if (cssW < 40) return;
  const px = Math.round(cssW * (window.devicePixelRatio || 1));
  if (cvs.width !== px) { cvs.width = px; cvs.height = px; }
  const cssSz = cssW + 'px';
  if (cvs.style.width !== cssSz) { cvs.style.width = cvs.style.height = cssSz; }
}

function updateMultiCanvas() {
  const cvs = document.getElementById('multi-canvas');
  if (!cvs) return;
  sizeCompassCanvas(cvs);
  drawCompass(cvs, 0, multiTargetAz, true, true, 0);
}

function azFromClick(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  const sz = rect.width;                 /* CSS size; works for any compass size */
  const x = e.clientX - rect.left - sz/2;
  const y = e.clientY - rect.top  - sz/2;
  /* Only accept clicks inside the compass circle */
  if (Math.sqrt(x*x + y*y) > sz/2) return null;
  let az = Math.atan2(x, -y) * 180 / Math.PI;
  if (az < 0) az += 360;
  return Math.round(az * 10) / 10;
}

/* ─── Map tab: antenna site plan ──────────────────────────────────────── */
/* Project GPS lat/lon (decimal degrees) onto a local flat X/Y plane in meters,
 * centered on the mean position of all rotors. Fine for site-scale distances. */
const METERS_PER_DEG_LAT = 111320;
let mapProj = null;   /* projection params of the last projectLatLon() call */
function projectLatLon(rawRotors) {
  if (!rawRotors.length) return [];
  const lats = rawRotors.map(r => r.pos_lat || 0);
  const lons = rawRotors.map(r => r.pos_lon || 0);
  const lat0 = lats.reduce((a,b) => a+b, 0) / lats.length;
  const lon0 = lons.reduce((a,b) => a+b, 0) / lons.length;
  const mPerDegLon = METERS_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180);
  mapProj = { lat0, lon0, mPerDegLon };
  return rawRotors.map(r => Object.assign({}, r, {
    pos_x: ((r.pos_lon || 0) - lon0) * mPerDegLon,
    pos_y: ((r.pos_lat || 0) - lat0) * METERS_PER_DEG_LAT
  }));
}

/* Project an arbitrary lat/lon through the same local plane as projectLatLon() —
 * used for intermediate points of great-circle direction lines in Grid view. */
function projPoint(lat, lon) {
  return { x: (lon - mapProj.lon0) * mapProj.mPerDegLon,
           y: (lat - mapProj.lat0) * METERS_PER_DEG_LAT };
}

/* ─── Map tab: Grid / Satellite view toggle ───────────────────────────── */
let mapView = localStorage.getItem('map_view') || 'grid';
let leafletMap = null;
let leafletTileErrorShown = false;

document.querySelectorAll('.map-view-btn').forEach(btn => {
  btn.addEventListener('click', () => setMapView(btn.dataset.view));
});

function setMapView(view) {
  mapView = view;
  localStorage.setItem('map_view', view);
  document.querySelectorAll('.map-view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const gridCanvas = document.getElementById('map-canvas');
  const satWrap    = document.getElementById('map-satellite-wrap');
  if (gridCanvas) gridCanvas.style.display = view === 'grid' ? '' : 'none';
  if (satWrap)    satWrap.style.display    = view === 'satellite' ? '' : 'none';
  if (view === 'satellite') {
    initLeafletMap();
    if (leafletMap) leafletMap.invalidateSize();
  }
  renderActiveMap();
}

function renderActiveMap() {
  renderMapLegend();
  if (mapView === 'satellite') renderMapSatellite();
  else renderMap();
}

/* ─── Map tab: legend in the title bar — rotor name + its line color ──── */
function renderMapLegend() {
  const el = document.getElementById('map-legend');
  if (!el) return;
  const rotors = (cfgCache && cfgCache.rotors) || [];
  const dark = !isLight();
  el.innerHTML = rotors.map((cr, idx) => {
    const live = state.rotors.find(sr => sr.name === cr.name);
    const hasData = !!(live && live.has_data);
    const color = hasData ? mapColor(idx, dark) : (dark ? '#666666' : '#aaaaaa');
    return `<span class="map-legend-item"><span class="map-legend-swatch" style="background:${color}"></span>${escHtml(cr.name)}</span>`;
  }).join('');
}

function initLeafletMap() {
  if (leafletMap || typeof L === 'undefined') return;
  leafletMap = L.map('map-leaflet', { attributionControl: true, maxZoom: 22 });
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 22,
    maxNativeZoom: 19,   /* Esri's native tile resolution — beyond this Leaflet upscales (blurry, but keeps zooming) */
    attribution: 'Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  }).addTo(leafletMap);
  leafletMap.setView([0, 0], 2);
  leafletMap.on('move zoom', renderMapSatellite);
  leafletMap.on('tileerror', () => {
    if (!leafletTileErrorShown) {
      leafletTileErrorShown = true;
      showToast('Satellite tiles failed to load — check internet connection', true);
    }
  });
}

/* Destination point given a start lat/lon, bearing (deg) and distance (m) — spherical earth,
 * used to draw a direction line of the correct real-world length regardless of map zoom. */
const EARTH_RADIUS_M = 6371000;
function destPoint(lat, lon, bearingDeg, distM) {
  const delta = distM / EARTH_RADIUS_M;
  const theta = bearingDeg * Math.PI / 180;
  const phi1 = lat * Math.PI / 180, lambda1 = lon * Math.PI / 180;
  const phi2 = Math.asin(Math.sin(phi1)*Math.cos(delta) + Math.cos(phi1)*Math.sin(delta)*Math.cos(theta));
  const lambda2 = lambda1 + Math.atan2(
    Math.sin(theta)*Math.sin(delta)*Math.cos(phi1),
    Math.cos(delta) - Math.sin(phi1)*Math.sin(phi2)
  );
  return { lat: phi2 * 180 / Math.PI, lon: lambda2 * 180 / Math.PI };
}

/* Text with a dark halo outline so labels stay legible over any photographic background */
function fillTextHalo(ctx, text, x, y) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/* Polyline "cased" in a dark outline first, like a road on a printed map — reads over any
 * satellite background instead of blending into similarly-colored terrain. */
function strokeCasedPolyline(ctx, pts, color, width) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [['rgba(0,0,0,.85)', width + 2.5], [color, width]].forEach(([c, w]) => {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.stroke();
  });
}

/* Great-circle segment count for a direction line: ~1 vertex per 2 km so long lines
 * follow the earth's curvature on the map; short site-scale lines stay a single segment. */
function greatCircleSegs(distM) {
  return Math.min(128, Math.max(1, Math.ceil(distM / 2000)));
}

/* Keep successive great-circle sample longitudes continuous across the ±180° antimeridian.
 * destPoint() returns principal-value longitudes; without unwrapping, a line crossing the
 * date line jumps 360° and draws a spurious horizontal streak across the whole map. */
function unwrapLon(lon, prevLon) {
  while (lon - prevLon >  180) lon -= 360;
  while (lon - prevLon < -180) lon += 360;
  return lon;
}

/* Ring cased the same way — a dark pass behind the translucent colored ring */
function strokeCasedArc(ctx, x, y, r, color, alpha, width) {
  ctx.strokeStyle = `rgba(0,0,0,${alpha * 0.9})`;
  ctx.lineWidth = width + 1.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.stroke();
  ctx.strokeStyle = hexToRgba(color, alpha);
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.stroke();
}

function renderMapSatellite() {
  const wrap    = document.getElementById('map-satellite-wrap');
  const canvas  = document.getElementById('map-overlay-canvas');
  const noMap   = document.getElementById('no-map');
  const mapCard = wrap ? wrap.closest('.map-card') : null;
  if (!wrap || !canvas || !mapCard) return;

  const rotors = (cfgCache && cfgCache.rotors) || [];
  if (!rotors.length) {
    mapCard.style.display = 'none';
    if (noMap) noMap.style.display = '';
    return;
  }
  mapCard.style.display = '';
  if (noMap) noMap.style.display = 'none';

  initLeafletMap();
  if (!leafletMap) return;

  /* Fit bounds once on first data — don't fight the user's own pan/zoom afterwards */
  if (!leafletMap._n1mmFitted) {
    const bounds = L.latLngBounds(rotors.map(r => [r.pos_lat || 0, r.pos_lon || 0]));
    leafletMap.fitBounds(bounds.pad(0.5), { maxZoom: 18 });
    leafletMap._n1mmFitted = true;
  }

  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(canvas.clientWidth  * dpr) || 600;
  const ch = Math.round(canvas.clientHeight * dpr) || 400;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const lw = canvas.clientWidth  || (cw / dpr);
  const lh = canvas.clientHeight || (ch / dpr);
  ctx.clearRect(0, 0, lw, lh);

  const dark = !isLight();

  /* Two passes: all rings/lines/dots first, then ALL labels on top — so one rotor's
   * line can never paint over another rotor's text, regardless of draw order. */
  const labelJobs = [];
  rotors.forEach((cr, idx) => {
    const ll   = [cr.pos_lat || 0, cr.pos_lon || 0];
    const pt   = leafletMap.latLngToContainerPoint(ll);
    const live = state.rotors.find(sr => sr.name === cr.name);
    const hasData = !!(live && live.has_data);
    const color = hasData ? mapColor(idx, dark) : (dark ? '#666666' : '#aaaaaa');

    /* Rings around the dot, cased in a dark outline for contrast on any terrain */
    [30, 20].forEach((rr, i) => {
      strokeCasedArc(ctx, pt.x, pt.y, rr, color, 0.35 + i*0.30, 1.5);
    });

    if (hasData) {
      const lineLenM = cr.map_line_len_m || MAP_DEFAULT_LINE_LEN_M;
      const segs = greatCircleSegs(lineLenM);
      const pts = [pt];
      let prevLon = ll[1];
      let minX = pt.x, maxX = pt.x;
      for (let k = 1; k <= segs; k++) {
        const d = destPoint(ll[0], ll[1], live.az, lineLenM * k / segs);
        prevLon = unwrapLon(d.lon, prevLon);
        const q = leafletMap.latLngToContainerPoint([d.lat, prevLon]);
        pts.push(q);
        if (q.x < minX) minX = q.x;
        if (q.x > maxX) maxX = q.x;
      }
      /* An unwrapped line runs into the adjacent repeated world copy — draw it at every
       * world offset that intersects the canvas so it re-enters on the visible side too. */
      const worldW = leafletMap.getPixelWorldBounds().getSize().x;
      const nFrom = Math.ceil((-maxX) / worldW), nTo = Math.floor((lw - minX) / worldW);
      for (let n = nFrom; n <= nTo; n++) {
        const shifted = n === 0 ? pts : pts.map(q => ({ x: q.x + n * worldW, y: q.y }));
        strokeCasedPolyline(ctx, shifted, color, 2.5);
      }
    }

    ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.stroke();

    labelJobs.push({ pt, name: cr.name, hasData, az: live && live.az });
  });

  /* Labels get a dark halo — satellite imagery has no predictable background color */
  labelJobs.forEach(job => {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    fillTextHalo(ctx, job.name, job.pt.x, job.pt.y - 14);

    if (job.hasData) {
      ctx.font = 'bold 15px sans-serif';
      ctx.textBaseline = 'top';
      fillTextHalo(ctx, Math.round(job.az) + '°', job.pt.x, job.pt.y + 14);
    }
  });
}

function renderMap() {
  const canvas  = document.getElementById('map-canvas');
  const noMap   = document.getElementById('no-map');
  const mapCard = canvas ? canvas.closest('.map-card') : null;
  if (!canvas || !mapCard) return;

  const rotors = projectLatLon((cfgCache && cfgCache.rotors) || []);
  if (!rotors.length) {
    mapCard.style.display = 'none';
    if (noMap) noMap.style.display = '';
    return;
  }
  mapCard.style.display = '';
  if (noMap) noMap.style.display = 'none';

  /* Sync canvas resolution to CSS display size */
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(canvas.clientWidth  * dpr) || 600;
  const ch = Math.round(canvas.clientHeight * dpr) || 400;
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width  = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const lw = canvas.clientWidth  || (cw / dpr);
  const lh = canvas.clientHeight || (ch / dpr);
  ctx.clearRect(0, 0, lw, lh);

  const dark = !isLight();

  /* World bounding box in meters, with padding so masts aren't on the edge */
  const xs = rotors.map(r => r.pos_x || 0);
  const ys = rotors.map(r => r.pos_y || 0);
  let minX = Math.min(...xs), maxX = Math.max(...xs);
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = Math.max(maxX - minX, maxY - minY, 10) * 0.3 + 5;
  minX -= pad; maxX += pad; minY -= pad; maxY += pad;
  const spanX = maxX - minX, spanY = maxY - minY;

  /* Margins for axis labels */
  const margin = 30;
  const pw = lw - margin*2, ph = lh - margin*2;

  /* Uniform scale (meters -> px), same on both axes so directions aren't skewed */
  const scale = Math.min(pw / spanX, ph / spanY);
  const usedW = spanX * scale, usedH = spanY * scale;
  const offX  = margin + (pw - usedW) / 2;
  const offY  = margin + (ph - usedH) / 2;

  /* World (x=east, y=north, meters) -> screen px, north up */
  const toPx = (wx, wy) => ({
    x: offX + (wx - minX) * scale,
    y: offY + (maxY - wy) * scale
  });

  /* ── Grid ── */
  const niceStep = span => {
    const raw = span / 6;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    return (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
  };
  const step = niceStep(Math.max(spanX, spanY));

  ctx.strokeStyle = dark ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.08)';
  ctx.lineWidth = 1;
  ctx.font = '9px sans-serif';
  ctx.fillStyle = dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.4)';

  for (let gx = Math.ceil(minX/step)*step; gx <= maxX; gx += step) {
    const p0 = toPx(gx, minY), p1 = toPx(gx, maxY);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(Math.round(gx) + 'm', p0.x, offY + usedH + 4);
  }
  for (let gy = Math.ceil(minY/step)*step; gy <= maxY; gy += step) {
    const p0 = toPx(minX, gy), p1 = toPx(maxX, gy);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(gy) + 'm', offX - 4, p0.y);
  }

  /* Border */
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.18)';
  ctx.strokeRect(offX, offY, usedW, usedH);

  /* North arrow */
  const naX = offX + usedW - 16, naY = offY + 18;
  ctx.strokeStyle = '#e05050'; ctx.fillStyle = '#e05050'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(naX, naY+14); ctx.lineTo(naX, naY-6); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(naX, naY-10); ctx.lineTo(naX-4, naY-2); ctx.lineTo(naX+4, naY-2);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText('N', naX, naY-10);

  /* ── Rotor markers + current-direction lines, one color per rotor ──
   * Two passes: all rings/lines/dots first, then ALL labels on top — so one rotor's
   * line can never paint over another rotor's text, regardless of draw order. */
  const labelJobs = [];
  rotors.forEach((cr, idx) => {
    const p = toPx(cr.pos_x || 0, cr.pos_y || 0);
    const live = state.rotors.find(sr => sr.name === cr.name);
    const hasData = !!(live && live.has_data);
    const color = hasData ? mapColor(idx, dark) : (dark ? '#666666' : '#aaaaaa');

    /* Rings around the dot */
    ctx.lineWidth = 2.2;
    [30, 20].forEach((rr, i) => {
      ctx.strokeStyle = hexToRgba(color, 0.40 + i*0.35);
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI*2); ctx.stroke();
    });

    if (hasData) {
      const lineLenM = cr.map_line_len_m || MAP_DEFAULT_LINE_LEN_M;
      const segs = greatCircleSegs(lineLenM);
      ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      let prevLon = cr.pos_lon || 0;
      for (let k = 1; k <= segs; k++) {
        const d = destPoint(cr.pos_lat || 0, cr.pos_lon || 0, live.az, lineLenM * k / segs);
        prevLon = unwrapLon(d.lon, prevLon);
        const m = projPoint(d.lat, prevLon);
        const q = toPx(m.x, m.y);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }

    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = dark ? '#2a2a2a' : '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

    labelJobs.push({ p, name: cr.name, hasData, az: live && live.az });
  });

  labelJobs.forEach(job => {
    ctx.fillStyle = dark ? '#fff' : '#111';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(job.name, job.p.x, job.p.y - 14);

    if (job.hasData) {
      ctx.font = 'bold 15px sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(Math.round(job.az) + '°', job.p.x, job.p.y + 14);
    }
  });
}

const clickTimers = {};   /* rotor name → setTimeout id */

function onCompassClick(e, canvas, rotorName) {
  const az = azFromClick(e, canvas);
  if (az === null) return;
  /* Delay single-click so a double-click can cancel it first */
  clearTimeout(clickTimers[rotorName]);
  clickTimers[rotorName] = setTimeout(() => {
    delete clickTimers[rotorName];
    requireControlAuth(() => {
      const dlg = document.getElementById('dlg-goto');
      document.getElementById('goto-rotor-name').textContent = rotorName;
      document.getElementById('goto-az').value = Math.round(az);
      dlg.style.display = 'flex';
      document.getElementById('btn-goto-cancel').onclick = () => dlg.style.display = 'none';
      document.getElementById('btn-goto-ok').onclick = () => {
        const goAz = parseFloat(document.getElementById('goto-az').value);
        if (isNaN(goAz)) return;
        dlg.style.display = 'none';
        sendGoto(rotorName, goAz);
      };
    });
  }, 250);
}

function onCompassDblClick(e, canvas, rotorName) {
  e.preventDefault();
  /* Cancel pending single-click popup */
  clearTimeout(clickTimers[rotorName]);
  delete clickTimers[rotorName];
  const az = azFromClick(e, canvas);
  if (az === null) return;
  requireControlAuth(async () => {
    const ok = await sendGoto(rotorName, az);
    if (ok !== false) showToast(rotorName + ' → ' + az.toFixed(1) + '°');
  });
}

/* ─── Meteo tab ──────────────────────────────────────────────────────── */
const meteoGrid = document.getElementById('meteo-grid');
const noMeteo   = document.getElementById('no-meteo');

/* Rendered once, updated in-place */
let meteoCardsBuilt = false;

function renderMeteo() {
  if (!state.wind) { noMeteo.style.display=''; meteoGrid.style.display='none'; return; }
  noMeteo.style.display='none'; meteoGrid.style.display='';
  if (!meteoCardsBuilt) buildMeteoCards();
  renderMeteoCards();
  renderWindRose();
}

function buildMeteoCards() {
  meteoCardsBuilt = true;
  meteoGrid.innerHTML = '';

  /* ── 1. Wind Monitor — always top-left (order:-1) ──────────────────── */
  const wmon = makeCard('mc-monitor', 'Wind Monitor', `
    <div class="wmon-status">
      <div class="storm-dot normal" id="mc-storm-dot"></div>
      <span id="mc-storm-lbl">Normal operation</span>
    </div>
    <div class="wmon-rows">
      <div class="wmon-row"><span class="wk">Source</span>    <span class="wv" id="mc-source">—</span></div>
      <div class="wmon-row"><span class="wk">Direction</span> <span class="wv" id="mc-dir-val">—</span></div>
      <div class="wmon-row"><span class="wk">Force</span>     <span class="wv" id="mc-bft">—</span></div>
      <div class="wmon-row"><span class="wk">Gust</span>      <span class="wv" id="mc-gust">—</span></div>
      <div class="wmon-row"><span class="wk">Threshold</span> <span class="wv" id="mc-thr">—</span></div>
      <div class="wmon-row"><span class="wk">Timer</span>     <span class="wv" id="mc-timer">—</span></div>
      <div class="wmon-row"><span class="wk">Last data</span> <span class="wv" id="mc-fetch">—</span></div>
    </div>
    <div style="display:flex;gap:6px;margin-top:8px">
      <button class="storm-btn off" id="mc-storm-btn" style="flex:2;font-size:12px;padding:9px 6px">Monitor OFF</button>
      <button class="storm-btn" id="mc-storm-force-btn" style="flex:1;font-size:12px;padding:9px 6px;background:var(--orange)" disabled>Activate</button>
    </div>
  `, 'wmon-card', 'wind');
  wmon.style.order = '-1';
  meteoGrid.appendChild(wmon);

  /* ── 2. Wind Direction ───────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-rose','Wind Direction',`
    <div class="wind-rose-wrap">
      <canvas id="mc-rose-canvas" width="180" height="180"></canvas>
    </div>
    <div style="text-align:center;font-size:11px;color:var(--text2);margin-top:4px;height:16px;overflow:hidden" id="mc-rose-lbl"></div>
  `));

  /* ── 4. Temperature ──────────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-temp','Temperature',`
    <div><span class="meteo-value" id="mc-temp-val">—</span><span class="meteo-unit">°C</span></div>
    <div class="meteo-row" style="margin-top:8px">
      <span class="key">Feels like</span><span class="val" id="mc-feels">—</span>
    </div>
  `,'mc-temp-card','temp'));

  /* ── 5. Humidity ─────────────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-hum','Humidity',`
    <div><span class="meteo-value" id="mc-hum-val">—</span><span class="meteo-unit">%RH</span></div>
  `,'mc-hum-card','hum'));

  /* ── 6. Barometer ────────────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-baro','Barometer',`
    <div><span class="meteo-value" id="mc-baro-val">—</span><span class="meteo-unit">hPa</span></div>
  `,'mc-baro-card','baro'));

  /* ── 7. Precipitation ────────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-precip','Precipitation',`
    <div><span class="meteo-value" id="mc-precip-val">—</span><span class="meteo-unit">mm/h</span></div>
  `,'mc-precip-card','precip'));

  /* ── 8. UV / Solar ───────────────────────────────────────────────────── */
  meteoGrid.appendChild(makeCard('mc-uv','UV / Solar',`
    <div class="meteo-row">
      <span class="key">UV index</span><span class="val" id="mc-uv-val">—</span>
    </div>
    <div class="meteo-row">
      <span class="key">Solar</span><span class="val" id="mc-solar-val">—</span>
    </div>
  `,'mc-uv-card','uvsolar'));

  /* Storm toggle permission: admins always, managers per checkbox */
  function requireStormToggle(cb) {
    requireRole(1, () => {
      if (roleLevel() === 1 && cfgCache && !cfgCache.perm_mgr_storm_toggle) {
        showToast('Insufficient permissions — storm control is disabled for managers', true);
        return;
      }
      cb();
    });
  }

  /* Monitor ON/OFF button — manager (with permission) or admin */
  document.getElementById('mc-storm-btn').addEventListener('click', () => {
    const btn = document.getElementById('mc-storm-btn');
    const on  = btn.classList.contains('off');
    requireStormToggle(() => sendStorm(on));
  });

  /* Force Activate button — bypass sustain, trigger immediately */
  document.getElementById('mc-storm-force-btn').addEventListener('click', () => {
    requireStormToggle(() => sendStormForce());
  });

  /* Chart button handlers (wind + meteo value cards) */
  meteoGrid.querySelectorAll('.hist-chart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.hist === 'wind') showWindHistChart();
      else showMeteoHistChart(btn.dataset.hist);
    });
  });
}

function makeCard(id, title, inner, extraClass, histKey) {
  const d = document.createElement('div');
  d.className = 'card' + (extraClass ? ' '+extraClass : '');
  d.id = id;
  const btn = histKey
    ? `<div class="card-actions"><button class="btn-icon hist-chart-btn" title="48h history" data-hist="${histKey}">${ICO_CHART}</button></div>`
    : '';
  d.innerHTML = `<div class="card-title">${title}${btn}</div>${inner}`;
  return d;
}

const BFT_COLORS = ['#27ae60','#2ecc71','#f1c40f','#f39c12','#e67e22','#e74c3c',
                    '#c0392b','#9b59b6','#8e44ad','#2980b9','#1abc9c','#16a085','#95a5a6'];
const COMPASS_DIRS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
function degToDir(d) { return COMPASS_DIRS[Math.round(d/22.5)%16]; }
function bftToMs(bft) {
  const ms=[0,0.3,1.6,3.4,5.5,8.0,10.8,13.9,17.2,20.8,24.5,28.5,32.7];
  return bft <= 12 ? ms[bft] : 32.7;
}

function fmtFetch(ts) {
  if (!ts || ts === 0) return '—';
  const d = new Date(ts * 1000);
  const pad = n => String(n).padStart(2,'0');
  return pad(d.getDate())+' '+['Jan','Feb','Mar','Apr','May','Jun',
    'Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]+' '+
    pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
}

function windSourceLabel(cfg) {
  if (!cfg) return '—';
  const src = cfg.wind_source || 'openmeteo';
  const map = { openmeteo:'Open-Meteo', yrno:'Yr.no', owm:'OpenWeatherMap',
                wapi:'WeatherAPI', ecowitt:'Ecowitt' };
  return map[src] || src;
}

function renderMeteoCards() {
  const w = state.wind;
  if (!w) return;

  /* ── Wind Monitor card ── */
  const corr = w.correcting;
  const dot  = document.getElementById('mc-storm-dot');
  const lbl  = document.getElementById('mc-storm-lbl');
  const btn  = document.getElementById('mc-storm-btn');
  if (dot) dot.className = 'storm-dot ' + (corr ? 'correcting' : 'normal');
  if (lbl) lbl.textContent = corr ? 'Storm correction active' : 'Normal operation';
  if (btn) { btn.className = 'storm-btn '+(w.storm?'on':'off');
             btn.textContent = w.storm ? 'Monitor ON' : 'Monitor OFF'; }
  const forceBtn = document.getElementById('mc-storm-force-btn');
  if (forceBtn) {
    forceBtn.disabled = !w.storm;
    forceBtn.style.opacity = w.storm ? '1' : '0.4';
  }

  /* ── Storm status in header ── */
  const hbadge = document.getElementById('storm-header-badge');
  if (hbadge) {
    if (corr) {
      hbadge.innerHTML = ICO_STORM + '<span class="shb-txt"> STORM</span>';
      hbadge.className = 'storm-header-badge correcting';
      hbadge.style.display = '';
    } else if (w.storm) {
      hbadge.innerHTML = ICO_STORM + '<span class="shb-txt"> STORM</span>';
      hbadge.className = 'storm-header-badge active';
      hbadge.style.display = '';
    } else {
      hbadge.style.display = 'none';
    }
  }

  const hasData = w.fetch > 0 || w.bft > 0 || w.dir > 0;
  /* Source label: active entry of the priority list (w.fallback = index) */
  let srcLabel;
  let fbActive = false;
  const prioArr = cfgCache && cfgCache.wind_priority
    ? cfgCache.wind_priority.split(',').map(s => s.trim()).filter(Boolean) : null;
  if (prioArr && prioArr.length) {
    const idx = Math.min(Math.max(0, w.fallback|0), prioArr.length - 1);
    fbActive = idx > 0;
    srcLabel = windSourceLabel({wind_source: prioArr[idx]})
             + (fbActive ? ` (prio ${idx+1} — fallback)` : '');
  } else {
    /* pre-2.13 server: old Ecowitt-only fallback flag */
    fbActive = !!(w.fallback && cfgCache && cfgCache.wind_ecowitt_fallback);
    srcLabel = fbActive
      ? windSourceLabel({wind_source: cfgCache.wind_ecowitt_fallback}) + ' (fallback)'
      : windSourceLabel(cfgCache);
  }
  setText('mc-source', srcLabel);
  /* Fallback badge on status line */
  const statusEl = document.getElementById('mc-storm-lbl');
  const dotEl    = document.getElementById('mc-storm-dot');
  if (fbActive && !w.correcting) {
    if (dotEl) dotEl.className = 'storm-dot fallback';
    if (statusEl) statusEl.textContent = 'Fallback source active';
  }
  setText('mc-dir-val', hasData ? Math.round(w.dir)+'°  '+degToDir(w.dir) : '—');
  setText('mc-bft',     hasData ? w.bft+' Bft' : '—');
  setText('mc-gust',    hasData ? w.gust.toFixed(1)+' m/s' : '—');
  setText('mc-thr',     (cfgCache ? cfgCache.storm_threshold_bft : '—')+' Bft');
  setText('mc-fetch',   fmtFetch(w.fetch));

  /* Timer display */
  const t = w.timer || 0;
  if (t > 0)       setText('mc-timer', t+'s → active');
  else if (t < 0)  setText('mc-timer', Math.abs(t)+'s → release');
  else             setText('mc-timer', '—');

  /* ── Conditional meteo cards ── */
  showCard('mc-temp-card',   w.temp   !== undefined);
  showCard('mc-hum-card',    w.hum    !== undefined);
  showCard('mc-baro-card',   w.baro   !== undefined);
  showCard('mc-precip-card', w.precip !== undefined);
  showCard('mc-uv-card',     w.uv !== undefined || w.solar !== undefined);

  if (w.temp   !== undefined) setText('mc-temp-val',   w.temp.toFixed(1));
  if (w.feels  !== undefined) setText('mc-feels',      w.feels.toFixed(1)+'°C');
  else                        setText('mc-feels','—');
  if (w.hum    !== undefined) setText('mc-hum-val',    Math.round(w.hum));
  if (w.baro   !== undefined) setText('mc-baro-val',   w.baro.toFixed(1));
  if (w.precip !== undefined) setText('mc-precip-val', w.precip.toFixed(1));
  if (w.uv     !== undefined) setText('mc-uv-val',     Math.round(w.uv));
  else                        setText('mc-uv-val','—');
  if (w.solar  !== undefined) setText('mc-solar-val',  Math.round(w.solar)+' W/m²');
  else                        setText('mc-solar-val','—');
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
function showCard(id, show) {
  const el = document.getElementById(id);
  if (el) el.style.display = show ? '' : 'none';
}

/* ─── Theme helper ────────────────────────────────────────────────────── */
function isLight() { return document.body.classList.contains('light'); }

/* roundRect polyfill for browsers without native support */
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    this.beginPath();
    this.moveTo(x+r, y);
    this.lineTo(x+w-r, y);  this.quadraticCurveTo(x+w, y,   x+w, y+r);
    this.lineTo(x+w, y+h-r); this.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    this.lineTo(x+r, y+h);  this.quadraticCurveTo(x,   y+h, x,   y+h-r);
    this.lineTo(x, y+r);    this.quadraticCurveTo(x,   y,   x+r, y);
    this.closePath();
  };
}

/* ─── Wind Rose ──────────────────────────────────────────────────────── */
function renderWindRose() {
  const canvas = document.getElementById('mc-rose-canvas');
  if (!canvas || !state.wind) return;
  const w = state.wind;
  const ctx = canvas.getContext('2d');
  const cw=canvas.width, ch=canvas.height, cx=cw/2, cy=ch/2, r=cx-10;
  const light = isLight();
  ctx.clearRect(0,0,cw,ch);

  /* Background */
  ctx.fillStyle = light ? '#dce8f8' : '#2a2a2a';
  ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = light ? 'rgba(0,0,0,.18)' : '#666666';
  ctx.lineWidth = light ? 1 : 2;
  ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();

  /* Cardinal rings */
  for (const rr of [r*.33,r*.66]) {
    ctx.strokeStyle = light ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.12)';
    ctx.lineWidth = light ? .7 : 1;
    ctx.setLineDash([3,3]);
    ctx.beginPath(); ctx.arc(cx,cy,rr,0,Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);
  }

  /* Tick marks */
  for (let deg=0; deg<360; deg+=10) {
    const trad = (deg-90)*Math.PI/180;
    const major = deg%90===0, mid = deg%30===0;
    const len = major ? 10 : mid ? 6 : 3;
    ctx.strokeStyle = major
      ? (light ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.85)')
      : mid
        ? (light ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.40)')
        : (light ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.18)');
    ctx.lineWidth = major ? 1.8 : mid ? 1.1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(cx+r*Math.cos(trad),       cy+r*Math.sin(trad));
    ctx.lineTo(cx+(r-len)*Math.cos(trad), cy+(r-len)*Math.sin(trad));
    ctx.stroke();
  }

  /* Cardinal labels */
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 11px sans-serif';
  const clbls={0:'N',90:'E',180:'S',270:'W'};
  for (const [d,l] of Object.entries(clbls)) {
    const lrad=(d-90)*Math.PI/180, rr=r-12;
    ctx.fillStyle = l==='N' ? '#e05050'
                  : (light ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.90)');
    ctx.fillText(l, cx+rr*Math.cos(lrad), cy+rr*Math.sin(lrad));
  }

  if (!w) {
    ctx.fillStyle = light ? 'rgba(0,0,0,.3)' : 'rgba(255,255,255,.3)';
    ctx.textAlign='center'; ctx.font='12px sans-serif'; ctx.fillText('NO DATA',cx,cy); return;
  }

  /* Arrow: tail at wind source, tip at centre */
  const dir = w.dir;
  const rad = (dir-90)*Math.PI/180;
  const tx = cx+r*.70*Math.cos(rad), ty = cy+r*.70*Math.sin(rad); /* tail */
  const hx = cx-r*.42*Math.cos(rad), hy = cy-r*.42*Math.sin(rad); /* head (near centre) */

  /* Shaft */
  ctx.strokeStyle = light ? '#2980b9' : '#5b9bd5'; ctx.lineWidth=3.5; ctx.setLineDash([]);
  ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(hx,hy); ctx.stroke();

  /* Arrow head */
  const hs=13, a=Math.atan2(hy-ty,hx-tx);
  ctx.fillStyle = light ? '#2980b9' : '#5b9bd5';
  ctx.beginPath();
  ctx.moveTo(hx,hy);
  ctx.lineTo(hx-hs*Math.cos(a-0.4),hy-hs*Math.sin(a-0.4));
  ctx.lineTo(hx-hs*Math.cos(a+0.4),hy-hs*Math.sin(a+0.4));
  ctx.closePath(); ctx.fill();

  /* Label */
  const lbl = document.getElementById('mc-rose-lbl');
  if (lbl) lbl.textContent = Math.round(dir)+'° '+degToDir(dir)+'  |  '+w.bft+' Bft';
}

/* ─── Wind History Graph ─────────────────────────────────────────────── */
function renderHistGraph() {
  const canvas = document.getElementById('mc-hist-canvas');
  if (!canvas) return;
  /* Sync canvas resolution to CSS display size */
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(canvas.clientWidth  * dpr) || 400;
  const ch = Math.round(canvas.clientHeight * dpr) || 120;
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width  = cw;
    canvas.height = ch;
  }
  const hist = state.hist;
  const ctx  = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const lw = canvas.clientWidth  || (cw / dpr);
  const lh = canvas.clientHeight || (ch / dpr);
  ctx.clearRect(0, 0, lw, lh);

  const dark = !isLight();

  /* Margins */
  const ml=34, mr=32, mt=10, mb=20;
  const pw=lw-ml-mr, ph=lh-mt-mb;
  const dx0=ml, dy0=mt;

  /* Direction axis: fixed 0-360 */
  const dTicks = [0, 90, 180, 270, 360];
  const dyOf   = d => dy0 + ph * (1 - d / 360);

  /* Bft axis: dynamic — scale to actual data max */
  const maxBftData = hist.length ? Math.max(...hist.map(h => h.bft)) : 0;
  const bftMax = Math.max(maxBftData, 3);
  const byOf   = b => dy0 + ph * (1 - b / bftMax);
  /* Generate nice ticks for Bft */
  function bftNiceTicks(max) {
    const step = max <= 4 ? 1 : max <= 8 ? 2 : 3;
    const ticks = [];
    for (let v = 0; v <= max; v += step) ticks.push(v);
    if (ticks[ticks.length - 1] < max) ticks.push(max);
    return ticks;
  }
  const bftTicks = bftNiceTicks(bftMax);

  /* Direction grid lines */
  ctx.setLineDash([3,3]); ctx.lineWidth=.6;
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
  for (const d of dTicks) {
    const y = dyOf(d);
    ctx.beginPath(); ctx.moveTo(dx0, y); ctx.lineTo(dx0+pw, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  /* Border */
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.18)';
  ctx.lineWidth=.8;
  ctx.strokeRect(dx0, dy0, pw, ph);

  /* Y labels: direction left, Bft right */
  ctx.font='9px sans-serif'; ctx.textBaseline='middle';
  ctx.fillStyle='#3498db'; ctx.textAlign='right';
  for (const d of dTicks) {
    ctx.fillText(d + '°', dx0-3, dyOf(d));
  }
  ctx.fillStyle='#e67e22'; ctx.textAlign='left';
  for (const b of bftTicks) {
    ctx.fillText(b, dx0+pw+3, byOf(b));
  }

  if (!hist.length) return;

  const n = hist.length;
  const xOf = i => dx0 + i / (Math.max(n-1, 1)) * pw;

  /* Direction line (blue) */
  ctx.strokeStyle='#3498db'; ctx.lineWidth=1.5; ctx.setLineDash([]);
  ctx.beginPath();
  monotonePath(ctx, hist.map((h, i) => ({ x: xOf(i), y: dyOf(h.dir) })));
  ctx.stroke();

  /* Bft line (orange) */
  ctx.strokeStyle='#e67e22'; ctx.lineWidth=1.5;
  ctx.beginPath();
  monotonePath(ctx, hist.map((h, i) => ({ x: xOf(i), y: byOf(h.bft) })));
  ctx.stroke();

  /* Time axis labels */
  ctx.fillStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.4)';
  ctx.font='8px sans-serif'; ctx.textAlign='center';
  if (n > 1) {
    const first = new Date(hist[0].ts*1000), last = new Date(hist[n-1].ts*1000);
    ctx.fillText(timeStr(first), dx0,    dy0+ph+12);
    ctx.fillText(timeStr(last),  dx0+pw, dy0+ph+12);
  }
}

function timeStr(d) {
  return d.getHours().toString().padStart(2,'0')+':'+d.getMinutes().toString().padStart(2,'0');
}


/* ─── Zoom + scroll helpers ───────────────────────────────────────────── */
const ZOOM_LEVELS = [
  { label:'30m', hours: 0.5 },
  { label:'1h',  hours: 1   },
  { label:'3h',  hours: 3   },
  { label:'6h',  hours: 6   },
  { label:'12h', hours: 12  },
  { label:'24h', hours: 24  },
  { label:'48h', hours: 48  },
];

/* Returns the visible slice given zoom + scroll position (0=oldest, 1=newest) */
function getHistSlice(full, zoomHours, scrollFrac) {
  if (!full.length) return [];
  const tFirst  = full[0].ts;
  const tLast   = full[full.length - 1].ts;
  const zoomSec = zoomHours * 3600;
  if (zoomSec >= tLast - tFirst) return full;
  const maxStart = tLast - zoomSec;
  const startTs  = tFirst + scrollFrac * (maxStart - tFirst);
  return full.filter(h => h.ts >= startTs && h.ts <= startTs + zoomSec);
}

/* Zoom button bar — calls onZoom(hours) on click, snaps scroll to newest */
function createZoomBar(onZoom, defaultHours) {
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;';
  ZOOM_LEVELS.forEach(lv => {
    const btn = document.createElement('button');
    btn.textContent = lv.label;
    btn.style.cssText = 'padding:2px 8px;font-size:11px;border-radius:4px;cursor:pointer;' +
      'border:1px solid var(--border,rgba(255,255,255,.15));background:transparent;color:var(--text2);transition:.1s';
    if (lv.hours === defaultHours) {
      btn.style.background  = 'var(--accent,#3498db)';
      btn.style.color       = '#fff';
      btn.style.borderColor = 'var(--accent,#3498db)';
    }
    btn.addEventListener('click', () => {
      bar.querySelectorAll('button').forEach(b => {
        b.style.background  = 'transparent';
        b.style.color       = 'var(--text2)';
        b.style.borderColor = 'var(--border,rgba(255,255,255,.15))';
      });
      btn.style.background  = 'var(--accent,#3498db)';
      btn.style.color       = '#fff';
      btn.style.borderColor = 'var(--accent,#3498db)';
      onZoom(lv.hours);
    });
    bar.appendChild(btn);
  });
  return bar;
}

/* ─── Monotone cubic path (Fritsch-Carlson) ──────────────────────────────
 * Draws a smooth curve through pts=[{x,y},...] that never overshoots.
 * Falls back to lineTo for < 3 points. */
function monotonePath(ctx, pts) {
  const n = pts.length;
  if (n === 0) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  if (n < 3) {
    for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
    return;
  }
  /* Compute inter-point slopes */
  const h = [], d = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = pts[i+1].x - pts[i].x || 1e-10;
    d[i] = (pts[i+1].y - pts[i].y) / h[i];
  }
  /* Initial tangents: average of neighbours */
  const m = new Array(n);
  m[0]   = d[0];
  m[n-1] = d[n-2];
  for (let i = 1; i < n - 1; i++) m[i] = (d[i-1] + d[i]) / 2;
  /* Fritsch-Carlson monotonicity fix */
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-10) { m[i] = m[i+1] = 0; continue; }
    const a = m[i] / d[i], b = m[i+1] / d[i];
    const s = a*a + b*b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i]   = t * a * d[i];
      m[i+1] = t * b * d[i];
    }
  }
  /* Draw bezier segments */
  for (let i = 0; i < n - 1; i++) {
    ctx.bezierCurveTo(
      pts[i].x   + h[i]/3,       pts[i].y   + m[i]   * h[i]/3,
      pts[i+1].x - h[i]/3,       pts[i+1].y - m[i+1] * h[i]/3,
      pts[i+1].x, pts[i+1].y
    );
  }
}

/* Attach zoom + scroll behaviour to a chart popup.
 * canvas   — the <canvas> element
 * scrollEl — the <input type="range"> element (shown/hidden automatically)
 * fullHist — complete dataset
 * drawFn   — drawFn(canvas, slice)
 * Returns an object with redraw() */
function attachZoomScroll(canvas, scrollEl, fullHist, drawFn) {
  let zoomHours = 48;
  let scrollFrac = 1.0;  /* 1 = newest (rightmost) */

  function redraw() {
    const slice = getHistSlice(fullHist, zoomHours, scrollFrac);
    drawFn(canvas, slice);

    /* Show scrollbar only when data is wider than the zoom window */
    const tFirst = fullHist[0]?.ts || 0;
    const tLast  = fullHist[fullHist.length - 1]?.ts || 0;
    const needScroll = fullHist.length > 1 && zoomHours * 3600 < (tLast - tFirst);
    scrollEl.parentElement.style.display = needScroll ? '' : 'none';
    /* Sync scrollbar thumb to current position */
    scrollEl.value = Math.round(scrollFrac * 1000);
  }

  scrollEl.addEventListener('input', () => {
    scrollFrac = scrollEl.value / 1000;
    redraw();
  });

  return {
    setZoom(hours) { zoomHours = hours; scrollFrac = 1.0; redraw(); },
    redraw
  };
}

/* ─── Wind history chart (48 h) — direction + Bft dual axis ─────────── */
async function showWindHistChart() {
  const r = await fetch('/api/hist-meteo', { headers: authHeader() });
  if (!r.ok) { showToast('Could not load history', true); return; }
  const hist = await r.json();

  const overlay = document.createElement('div');
  overlay.className = 'dlg-overlay';
  overlay.style.zIndex = '200';
  overlay.innerHTML = `
    <div class="dlg" style="width:min(96vw,1400px);max-width:min(96vw,1400px);max-height:90vh;overflow-y:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <h3 style="margin:0;font-size:15px">Wind history</h3>
        <button class="btn-icon" id="whchart-close">${ICO_CLOSE}</button>
      </div>
      <div id="whchart-zoombar"></div>
      <div class="graph-wrap"><canvas id="whchart-canvas" height="130"></canvas></div>
      <div style="padding:2px 0;display:none" id="whchart-scroll-wrap">
        <input type="range" id="whchart-scroll" min="0" max="1000" value="1000"
          style="width:100%;height:14px;cursor:pointer;accent-color:var(--accent,#3498db)">
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--text2);margin-top:4px;align-items:center">
        <span style="display:flex;align-items:center;gap:4px;color:#3498db"><svg width="18" height="4" viewBox="0 0 18 4"><line x1="0" y1="2" x2="18" y2="2" stroke="#3498db" stroke-width="2.5"/></svg> Direction (°)</span>
        <span style="display:flex;align-items:center;gap:4px;color:#e67e22"><svg width="18" height="4" viewBox="0 0 18 4"><line x1="0" y1="2" x2="18" y2="2" stroke="#e67e22" stroke-width="2.5"/></svg> Force (Bft)</span>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#whchart-close').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  const canvas    = overlay.querySelector('#whchart-canvas');
  const scrollEl  = overlay.querySelector('#whchart-scroll');
  const ctrl      = attachZoomScroll(canvas, scrollEl, hist,
                      (cvs, slice) => requestAnimationFrame(() => drawWindHistChart(cvs, slice)));

  const zoomBar = createZoomBar(h => ctrl.setZoom(h), 48);
  overlay.querySelector('#whchart-zoombar').appendChild(zoomBar);
  requestAnimationFrame(() => ctrl.redraw());
}

function drawWindHistChart(canvas, hist) {
  const dpr = window.devicePixelRatio || 1;
  const lw  = canvas.clientWidth  || 560;
  const lh  = canvas.clientHeight || 180;
  canvas.width  = Math.round(lw * dpr);
  canvas.height = Math.round(lh * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, lw, lh);

  const dark = !isLight();
  const ml=34, mr=32, mt=10, mb=28;
  const pw = lw-ml-mr, ph = lh-mt-mb;
  const dx0=ml, dy0=mt;

  /* Direction: fixed 0-360 left axis */
  const dTicks = [0, 90, 180, 270, 360];
  const dyOf   = d => dy0 + ph * (1 - d / 360);

  /* Bft: dynamic right axis */
  const maxBftData = hist.length ? Math.max(...hist.map(h => h.bft || 0)) : 0;
  const bftMax = Math.max(maxBftData, 3);
  const byOf   = b => dy0 + ph * (1 - b / bftMax);
  function bftNiceTicks(max) {
    const step = max <= 4 ? 1 : max <= 8 ? 2 : 3;
    const ticks = [];
    for (let v = 0; v <= max; v += step) ticks.push(v);
    if (ticks[ticks.length-1] < max) ticks.push(max);
    return ticks;
  }
  const bftTicks = bftNiceTicks(bftMax);

  /* Grid (direction ticks) */
  ctx.setLineDash([3,3]); ctx.lineWidth=.6;
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
  for (const d of dTicks) {
    const y = dyOf(d);
    ctx.beginPath(); ctx.moveTo(dx0, y); ctx.lineTo(dx0+pw, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  /* Border */
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.18)';
  ctx.lineWidth=.8; ctx.strokeRect(dx0, dy0, pw, ph);

  /* Y labels: direction left, Bft right */
  ctx.font='9px sans-serif'; ctx.textBaseline='middle';
  ctx.fillStyle='#3498db'; ctx.textAlign='right';
  for (const d of dTicks) ctx.fillText(d+'°', dx0-3, dyOf(d));
  ctx.fillStyle='#e67e22'; ctx.textAlign='left';
  for (const b of bftTicks) ctx.fillText(b, dx0+pw+3, byOf(b));

  if (!hist.length) {
    ctx.fillStyle = dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)';
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='12px sans-serif';
    ctx.fillText('No data yet', lw/2, lh/2); return;
  }

  const n = hist.length;
  const tMin = hist[0].ts, tMax = hist[n-1].ts;
  const tRange = Math.max(tMax - tMin, 1);
  const xOf = t => dx0 + (t - tMin) / tRange * pw;

  /* Direction line */
  ctx.strokeStyle='#3498db'; ctx.lineWidth=1.8; ctx.setLineDash([]);
  ctx.beginPath();
  monotonePath(ctx, hist.map(h => ({ x: xOf(h.ts), y: dyOf(h.dir) })));
  ctx.stroke();

  /* Bft line */
  ctx.strokeStyle='#e67e22'; ctx.lineWidth=1.8;
  ctx.beginPath();
  monotonePath(ctx, hist.map(h => ({ x: xOf(h.ts), y: byOf(h.bft||0) })));
  ctx.stroke();

  /* X time labels */
  ctx.fillStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.4)';
  ctx.font='8px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
  const nLbl = Math.min(6, n);
  for (let i = 0; i < nLbl; i++) {
    const idx = Math.round(i * (n-1) / Math.max(nLbl-1, 1));
    const h   = hist[idx];
    const d   = new Date(h.ts * 1000);
    ctx.fillText(`${d.getDate()}/${d.getMonth()+1} ${timeStr(d)}`, xOf(h.ts), dy0+ph+4);
  }
}

/* ─── Meteo history chart (48 h) ─────────────────────────────────────── */
const HIST_CHART_SPECS = {
  temp:    { title:'Temperature — 48h',  fields:['temp','feels'],   labels:['Temperature','Feels like'],  colors:['#e74c3c','#e67e22'], unit:'°C'   },
  hum:     { title:'Humidity — 48h',     fields:['hum'],            labels:['Humidity'],                  colors:['#3498db'],           unit:'%'    },
  baro:    { title:'Barometer — 48h',    fields:['baro'],           labels:['Pressure'],                  colors:['#9b59b6'],           unit:' hPa' },
  precip:  { title:'Precipitation — 48h',fields:['precip'],         labels:['Precipitation'],             colors:['#2980b9'],           unit:' mm/h'},
  uvsolar: { title:'UV / Solar — 48h',   fields:['uv','solar'],     labels:['UV index','Solar W/m²'],     colors:['#f1c40f','#e67e22'], unit:''     },
};

async function showMeteoHistChart(key) {
  const spec = HIST_CHART_SPECS[key];
  if (!spec) return;

  const r = await fetch('/api/hist-meteo', { headers: authHeader() });
  if (!r.ok) { showToast('Could not load history', true); return; }
  const hist = await r.json();

  const overlay = document.createElement('div');
  overlay.className = 'dlg-overlay';
  overlay.style.zIndex = '200';

  const legend = spec.fields.map((f, i) => `
    <span style="display:flex;align-items:center;gap:4px;color:${spec.colors[i]}">
      <svg width="18" height="4" viewBox="0 0 18 4"><line x1="0" y1="2" x2="18" y2="2" stroke="${spec.colors[i]}" stroke-width="2.5"/></svg>
      ${spec.labels[i]}
    </span>`).join('');

  overlay.innerHTML = `
    <div class="dlg" style="width:min(96vw,1400px);max-width:min(96vw,1400px);max-height:90vh;overflow-y:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <h3 style="margin:0;font-size:15px">${spec.title.replace(' — 48h','')}</h3>
        <button class="btn-icon" id="hchart-close">${ICO_CLOSE}</button>
      </div>
      <div id="hchart-zoombar"></div>
      <div class="graph-wrap"><canvas id="hchart-canvas" height="130"></canvas></div>
      <div style="padding:2px 0;display:none" id="hchart-scroll-wrap">
        <input type="range" id="hchart-scroll" min="0" max="1000" value="1000"
          style="width:100%;height:14px;cursor:pointer;accent-color:var(--accent,#3498db)">
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--text2);margin-top:4px;align-items:center">
        ${legend}
      </div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.querySelector('#hchart-close').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  const canvas   = overlay.querySelector('#hchart-canvas');
  const scrollEl = overlay.querySelector('#hchart-scroll');
  const ctrl     = attachZoomScroll(canvas, scrollEl, hist,
                     (cvs, slice) => requestAnimationFrame(() => drawMeteoHistChart(cvs, slice, spec)));

  const zoomBar = createZoomBar(h => ctrl.setZoom(h), 48);
  overlay.querySelector('#hchart-zoombar').appendChild(zoomBar);
  requestAnimationFrame(() => ctrl.redraw());
}

function drawMeteoHistChart(canvas, hist, spec) {
  const dpr = window.devicePixelRatio || 1;
  const lw  = canvas.clientWidth  || 560;
  const lh  = canvas.clientHeight || 180;
  canvas.width  = Math.round(lw * dpr);
  canvas.height = Math.round(lh * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, lw, lh);

  const dark = !isLight();
  const ml=42, mr=16, mt=10, mb=28;
  const pw = lw-ml-mr, ph = lh-mt-mb;
  const dx0=ml, dy0=mt;

  /* Filter to entries that have at least one requested field */
  const data = hist.filter(h => spec.fields.some(f => h[f] !== undefined && h[f] !== null));

  if (data.length === 0) {
    ctx.fillStyle = dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)';
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='12px sans-serif';
    ctx.fillText('No data yet — history builds up over time', lw/2, lh/2);
    return;
  }

  /* Y range */
  let yMin = Infinity, yMax = -Infinity;
  for (const h of data) {
    for (const f of spec.fields) {
      if (h[f] !== undefined && h[f] !== null) {
        yMin = Math.min(yMin, h[f]); yMax = Math.max(yMax, h[f]);
      }
    }
  }
  if (yMin === yMax) { yMin -= 1; yMax += 1; }
  const yPad = (yMax - yMin) * 0.08 || 1;
  yMin -= yPad; yMax += yPad;

  /* X range */
  const tMin = data[0].ts, tMax = data[data.length-1].ts;
  const tRange = Math.max(tMax - tMin, 1);
  const xOf = t => dx0 + (t - tMin) / tRange * pw;
  const yOf = v => dy0 + ph * (1 - (v - yMin) / (yMax - yMin));

  /* Nice Y ticks */
  function niceTicks(min, max, n) {
    const range = max - min, rough = range / n;
    const mag   = Math.pow(10, Math.floor(Math.log10(Math.abs(rough) || 1)));
    const step  = [1,2,2.5,5,10].map(s => s*mag).find(s => s >= rough) || rough;
    const ticks = [];
    for (let v = Math.ceil(min/step)*step; v <= max + step*0.01; v += step)
      ticks.push(parseFloat(v.toFixed(10)));
    return ticks;
  }
  const yTicks = niceTicks(yMin, yMax, 4);

  /* Grid */
  ctx.setLineDash([3,3]); ctx.lineWidth=.6;
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
  for (const v of yTicks) {
    const y = yOf(v);
    if (y < dy0-2 || y > dy0+ph+2) continue;
    ctx.beginPath(); ctx.moveTo(dx0, y); ctx.lineTo(dx0+pw, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  /* Border */
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.18)';
  ctx.lineWidth=.8; ctx.strokeRect(dx0, dy0, pw, ph);

  /* Y labels */
  ctx.font='9px sans-serif'; ctx.textBaseline='middle'; ctx.textAlign='right';
  ctx.fillStyle = spec.colors[0];
  for (const v of yTicks) {
    const y = yOf(v);
    if (y < dy0-2 || y > dy0+ph+2) continue;
    const label = spec.unit ? v + spec.unit : String(v);
    ctx.fillText(label, dx0-3, y);
  }

  /* Data lines — split on gaps (null/undefined), monotone smooth */
  for (let fi = 0; fi < spec.fields.length; fi++) {
    const f = spec.fields[fi];
    ctx.strokeStyle = spec.colors[fi]; ctx.lineWidth = 1.8; ctx.setLineDash([]);
    ctx.beginPath();
    let seg = [];
    for (const h of data) {
      if (h[f] === undefined || h[f] === null) {
        if (seg.length) { monotonePath(ctx, seg); seg = []; }
        continue;
      }
      seg.push({ x: xOf(h.ts), y: yOf(h[f]) });
    }
    if (seg.length) monotonePath(ctx, seg);
    ctx.stroke();
  }

  /* X time labels — show up to 6 evenly spaced */
  ctx.fillStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.4)';
  ctx.font='8px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
  const nLbl = Math.min(6, data.length);
  for (let i = 0; i < nLbl; i++) {
    const idx = Math.round(i * (data.length-1) / Math.max(nLbl-1,1));
    const h   = data[idx];
    const d   = new Date(h.ts * 1000);
    const lbl = `${d.getDate()}/${d.getMonth()+1} ${timeStr(d)}`;
    ctx.fillText(lbl, xOf(h.ts), dy0+ph+4);
  }
}

/* ─── Utility ────────────────────────────────────────────────────────── */
function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ═══════════════════════════════════════════════════════════════════════
 * Configuration UI
 * ═══════════════════════════════════════════════════════════════════════ */

let cfgCache = null;   /* last loaded config from /api/config */
let devCache  = null;  /* last loaded device list */

async function loadConfig() {
  const r = await fetch('/api/config', { headers: authHeader() });
  if (!r.ok) return null;
  cfgCache = await r.json();
  updatePropToggle();
  return cfgCache;
}

async function loadDevices() {
  const r = await fetch('/api/devices', {
    headers: authToken ? {'Authorization':'Bearer '+authToken} : {}
  });
  if (!r.ok) return [];
  devCache = await r.json();
  return devCache;
}

async function saveConfig(cfg, restartServer) {
  const body = Object.assign({}, cfg, { restart_server: restartServer ? 1 : 0 });
  const r = await fetch('/api/config', {
    method: 'POST',
    headers: {'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify(body)
  });
  if (r.ok) propCacheClear();   /* power/mode/band may have changed */
  return r;
}

/* ─── VOACAP propagation overlay ─────────────────────────────────────────
 * /api/prop?mhz=… serves the OHB area-coverage map (zlib'd RGB565 BMP pair,
 * equirectangular). Here it is inflated, parsed and re-projected to an
 * azimuthal-equidistant disc centred on the station, which drawCompass()
 * blends under the compass rose. One disc per band, cached 15 minutes. */
const BAND_MHZ = { '160m':1.85, '80m':3.65, '60m':5.36, '40m':7.1, '30m':10.12,
                   '20m':14.1, '17m':18.1, '15m':21.1, '12m':24.95, '10m':28.4,
                   '6m':50.1 };
const PROP_DISC_SIZE = 360;
const PROP_TTL_MS    = 15 * 60 * 1000;
const propCache = {};   /* band -> {ts, disc, loading} */

function propCacheClear() { for (const k in propCache) delete propCache[k]; }

/* Configured server-side (Settings -> Rotors) and supported by the browser */
function propConfigured() {
  return !!(cfgCache && cfgCache.prop_enabled) &&
         typeof DecompressionStream !== 'undefined';
}

/* Header on/off switch: per viewer, remembered in localStorage (default on) */
let propOn = (() => { try { return localStorage.getItem('prop_overlay') !== '0'; }
                      catch (e) { return true; } })();

function propEnabled() { return propConfigured() && propOn; }

function setPropOn(on) {
  propOn = on;
  try { localStorage.setItem('prop_overlay', on ? '1' : '0'); } catch (e) {}
  updatePropToggle();
  renderRotors();          /* also redraws the fullscreen rotor view */
}

/* Switch only shown when VOACAP is configured */
function updatePropToggle() {
  const el = document.getElementById('prop-toggle');
  if (!el) return;
  el.style.display = propConfigured() ? '' : 'none';
  document.getElementById('prop-toggle-cb').checked = propOn;
  propPoll();
}

/* ─── VOACAP server status ───────────────────────────────────────────────
 * /api/prop/status: is the local server up, and per band: queued, busy, ready
 * or error. Shown next to the header switch (short) and in Settings → Rotors
 * (in full). Polled every 2 s while something is going on or the settings are
 * open, otherwise every 15 s. */
let propStatus    = null;
let propPollTimer = null;
let propPollBusy  = false;
const propFetched = {};   /* band -> server time of the map shown */

function propDuration(s) { return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; }

function propBandText(b) {
  const old = b.map ? `, showing the map of ${String(b.hour).padStart(2, '0')}:00 UTC` : '';
  if (b.state === 'busy')   return `calculating… ${propDuration(b.secs)}${old}`;
  if (b.state === 'ready')  return `ready, map of ${String(b.hour).padStart(2, '0')}:00 UTC` +
                                   (b.took ? `, took ${propDuration(b.took)}` : '');
  if (b.state === 'error')  return `failed: ${b.error}. Next try in ${propDuration(b.secs)}${old}`;
  return `waiting for its turn${old}`;
}

/* One word + colour for the header, the same as a sentence for the tooltip */
function propSummary(st) {
  const by = s => st.bands.filter(b => b.state === s);
  if (!st.bands.length)     return ['', 'no band', 'No band selected: Settings → Rotors → Edit → Band overlay'];
  if (by('busy').length)    return ['busy', by('busy')[0].band + '…', 'Calculating the map'];
  if (st.up === 0)          return ['error', 'offline', 'The VOACAP server on this machine is not running'];
  if (by('error').length)   return ['error', 'error', 'A map could not be calculated'];
  if (by('queued').length)  return ['busy', 'waiting', 'Maps are waiting for their turn'];
  return ['ready', '', 'All maps are up to date'];
}

function renderPropStatus() {
  const st = propStatus;
  const head = document.getElementById('prop-state');
  const sum = st && st.enabled ? propSummary(st) : null;
  if (head) {
    head.style.display = sum ? '' : 'none';
    if (sum) {
      head.className = 'prop-state ' + sum[0];
      head.textContent = sum[1];
      document.getElementById('prop-toggle').title = 'VOACAP propagation overlay on/off\n' + sum[2] +
        st.bands.map(b => `\n${b.band}: ${propBandText(b)}`).join('');
    }
  }
  const box = document.getElementById('pr-status');
  if (!box) return;
  if (!st) { box.textContent = 'Status unknown'; return; }
  const line = (cls, text) => `<div><span class="prop-state ${cls}">${escHtml(text)}</span></div>`;
  const cls = { busy:'busy', ready:'ready', error:'error', queued:'' };
  box.innerHTML =
    (st.local ? line(st.up ? 'ready' : 'error', st.up ? 'Server on this machine: running'
                                                      : 'Server on this machine: not running') : '') +
    (!st.enabled ? line('', 'Overlay is off, no maps are calculated. Tick "Show on rotor compasses" and save.') :
     st.bands.length ? st.bands.map(b => line(cls[b.state], `${b.band}: ${propBandText(b)}`)).join('')
                     : line('', 'No band selected yet (Edit a rotor → Band overlay)'));
}

async function propPoll() {
  if (propPollBusy) return;
  clearTimeout(propPollTimer);
  const open = !!document.getElementById('pr-status');
  if (!propConfigured() && !open) { propStatus = null; renderPropStatus(); return; }
  propPollBusy = true;
  try {
    const r = await fetch('/api/prop/status');
    propStatus = r.ok ? await r.json() : null;
  } catch (e) { propStatus = null; }
  propPollBusy = false;
  /* A new map is ready on the server: load it now instead of after the TTL */
  let fresh = false;
  for (const b of (propStatus ? propStatus.bands : [])) {
    if (b.map && propFetched[b.band] !== b.fetched) {
      if (propCache[b.band]) { propCache[b.band].ts = -Infinity; fresh = true; }
      propFetched[b.band] = b.fetched;
    }
  }
  if (fresh) renderRotors();
  renderPropStatus();
  const active = propStatus && propStatus.bands.some(b => b.state === 'busy' || b.state === 'queued');
  clearTimeout(propPollTimer);
  propPollTimer = setTimeout(propPoll, open || active ? 2000 : 15000);
}

async function propInflate(bytes) {
  const ds = new DecompressionStream('deflate');     /* zlib format */
  const resp = new Response(new Blob([bytes]).stream().pipeThrough(ds));
  return new Uint8Array(await resp.arrayBuffer());
}

/* RGB565 BITMAPV4 (top-down or bottom-up) → {w, h, rgba} */
function propParseBmp(b) {
  if (b.length < 122 || b[0] !== 0x42 || b[1] !== 0x4D) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const off = dv.getUint32(10, true);
  const w   = dv.getInt32(18, true);
  let   h   = dv.getInt32(22, true);
  const topDown = h < 0; if (topDown) h = -h;
  if (w <= 0 || h <= 0 || w > 2048 || h > 1024) return null;
  const rowBytes = (w * 2 + 3) & ~3;
  if (off + rowBytes * h > b.length) return null;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    let s = off + (topDown ? y : h - 1 - y) * rowBytes;
    let d = y * w * 4;
    for (let x = 0; x < w; x++, s += 2, d += 4) {
      const v = dv.getUint16(s, true);
      rgba[d]     = ((v >> 11) & 0x1F) * 255 / 31;
      rgba[d + 1] = ((v >> 5)  & 0x3F) * 255 / 63;
      rgba[d + 2] = ( v        & 0x1F) * 255 / 31;
      rgba[d + 3] = 255;
    }
  }
  return { w, h, rgba };
}

async function propFetchGrid(band) {
  const mhz = BAND_MHZ[band];
  if (!mhz) return null;
  const r = await fetch('/api/prop?mhz=' + mhz);
  if (!r.ok) return null;
  const body = new Uint8Array(await r.arrayBuffer());
  const lens = (r.headers.get('X-2Z-Lengths') || '').trim().split(/\s+/).map(Number);
  let day = null;
  if (lens.length >= 1 && lens[0] > 0 && lens[0] <= body.length)
    day = await propInflate(body.subarray(0, lens[0]));   /* day frame only */
  else if (body[0] === 0x42 && body[1] === 0x4D)
    day = body;                                           /* uncompressed fallback */
  const grid = day ? propParseBmp(day) : null;
  if (grid) propStyleGrid(grid);
  return grid;
}

/* Clean up the raw VOACAP render for use as a compass overlay:
 * - grey "dead" areas (the low end of the REL palette) → transparent,
 *   so closed directions simply show the normal rose
 * - coloured areas (actual openings) get a saturation boost
 * - the coverage layer is blurred: VOACAP computes on a coarse grid, and its
 *   blocky cell edges turn into "half moon" scallops once re-projected
 *   around the station; blurring before projection makes them flow smoothly
 * - coastlines/borders stay sharp on top, in a neutral grey-blue that reads
 *   on both the light and the dark dial face */
const PROP_COAST = [96, 108, 126];   /* coastline colour (works on both themes) */
const PROP_BLUR  = 4;                /* box radius in grid px, applied twice */
function propStyleGrid(grid) {
  const d = grid.rgba, gw = grid.w, gh = grid.h, n = gw * gh;
  const coast = new Uint8Array(n);
  const cov   = new Float32Array(n * 4);   /* premultiplied RGBA, 0..1 alpha */
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 60) { coast[p] = 1; continue; }   /* coastline / border pixel */
    if (mx - mn < 30) continue;                /* grey = no propagation */
    /* Boost saturation — the raw VOACAP colours are pale pastels that
     * wash out further when blended over the rose */
    const avg = (r + g + b) / 3;
    const a = Math.min(255, (mx - mn - 30) * 8 + 110) / 255;
    cov[i]     = Math.max(0, Math.min(255, avg + (r - avg) * 1.8)) * a;
    cov[i + 1] = Math.max(0, Math.min(255, avg + (g - avg) * 1.8)) * a;
    cov[i + 2] = Math.max(0, Math.min(255, avg + (b - avg) * 1.8)) * a;
    cov[i + 3] = a;
  }
  /* Coastline pixels carry no coverage of their own: fill them from the
   * neighbours so the lines do not cut gaps into the blurred colour */
  for (let p = 0; p < n; p++) {
    if (!coast[p]) continue;
    const x = p % gw, y = (p - x) / gw;
    const nb = [y * gw + (x + 1) % gw, y * gw + (x + gw - 1) % gw,
                Math.max(0, y - 1) * gw + x, Math.min(gh - 1, y + 1) * gw + x];
    let c = 0; const acc = [0, 0, 0, 0];
    for (const q of nb) if (!coast[q]) { for (let k = 0; k < 4; k++) acc[k] += cov[q * 4 + k]; c++; }
    if (c) for (let k = 0; k < 4; k++) cov[p * 4 + k] = acc[k] / c;
  }
  propBoxBlur(cov, gw, gh, PROP_BLUR);
  propBoxBlur(cov, gw, gh, PROP_BLUR);
  /* Back to straight RGBA */
  for (let i = 0; i < n * 4; i += 4) {
    const a = cov[i + 3];
    if (a < 0.02) { d[i + 3] = 0; continue; }
    d[i] = cov[i] / a; d[i + 1] = cov[i + 1] / a; d[i + 2] = cov[i + 2] / a;
    d[i + 3] = a * 255;
  }
  /* Sharp coastlines on top; thickened by one pixel into (nearly) empty
   * neighbours so the world map stays continuous after re-projection */
  for (let p = 0; p < n; p++) {
    if (!coast[p]) continue;
    const j = p * 4;
    d[j] = PROP_COAST[0]; d[j + 1] = PROP_COAST[1]; d[j + 2] = PROP_COAST[2]; d[j + 3] = 235;
    const x = p % gw, y = (p - x) / gw;
    const nb = [y * gw + (x + 1) % gw, y * gw + (x + gw - 1) % gw,
                Math.max(0, y - 1) * gw + x, Math.min(gh - 1, y + 1) * gw + x];
    for (const q of nb) {
      const k = q * 4;
      if (!coast[q] && d[k + 3] < 40) {
        d[k] = PROP_COAST[0]; d[k + 1] = PROP_COAST[1]; d[k + 2] = PROP_COAST[2];
        d[k + 3] = 150;
      }
    }
  }
}

/* In-place separable box blur on premultiplied RGBA floats; x wraps around
 * the date line, y clamps at the poles */
function propBoxBlur(buf, w, h, rad) {
  const tmp = new Float32Array(buf.length);
  const win = 2 * rad + 1;
  for (let y = 0; y < h; y++) {                       /* horizontal → tmp */
    const row = y * w;
    for (let k = 0; k < 4; k++) {
      let sum = 0;
      for (let i = -rad; i <= rad; i++) sum += buf[(row + ((i % w) + w) % w) * 4 + k];
      for (let x = 0; x < w; x++) {
        tmp[(row + x) * 4 + k] = sum / win;
        sum += buf[(row + (x + rad + 1) % w) * 4 + k]
             - buf[(row + ((x - rad) % w + w) % w) * 4 + k];
      }
    }
  }
  for (let x = 0; x < w; x++) {                       /* vertical → buf */
    for (let k = 0; k < 4; k++) {
      let sum = 0;
      for (let i = -rad; i <= rad; i++) sum += tmp[(Math.min(h - 1, Math.max(0, i)) * w + x) * 4 + k];
      for (let y = 0; y < h; y++) {
        buf[(y * w + x) * 4 + k] = sum / win;
        sum += tmp[(Math.min(h - 1, y + rad + 1) * w + x) * 4 + k]
             - tmp[(Math.max(0, y - rad) * w + x) * 4 + k];
      }
    }
  }
}

/* Re-project the equirectangular grid to an azimuthal-equidistant disc:
 * centre = own station, north up, rim = antipode. Bilinear sampling
 * (with longitude wrap) keeps large discs smooth. */
function propBuildDisc(grid, size, lat0, lon0) {
  const cvs = document.createElement('canvas');
  cvs.width = cvs.height = size;
  const ctx = cvs.getContext('2d');
  const img = ctx.createImageData(size, size);
  const R  = size / 2;
  const p1 = lat0 * Math.PI / 180, l1 = lon0 * Math.PI / 180;
  const sinp1 = Math.sin(p1), cosp1 = Math.cos(p1);
  const gw = grid.w, gh = grid.h, src = grid.rgba;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - R + 0.5, dy = y - R + 0.5;
      const rho = Math.hypot(dx, dy) / R;
      if (rho > 1) continue;                      /* outside disc: transparent */
      const az = Math.atan2(dx, -dy);             /* 0 = north, clockwise */
      const c  = rho * Math.PI;                   /* angular distance */
      const sinc = Math.sin(c), cosc = Math.cos(c);
      const p2 = Math.asin(sinp1 * cosc + cosp1 * sinc * Math.cos(az));
      const l2 = l1 + Math.atan2(Math.sin(az) * sinc * cosp1,
                                 cosc - sinp1 * Math.sin(p2));
      /* Bilinear sample; x wraps around the date line, y clamps at poles */
      const fx = (((l2 * 180 / Math.PI + 540) % 360) / 360) * gw - 0.5;
      const fy = ((90 - p2 * 180 / Math.PI) / 180) * gh - 0.5;
      let x0 = Math.floor(fx), y0 = Math.floor(fy);
      const wx = fx - x0, wy = fy - y0;
      x0 = ((x0 % gw) + gw) % gw;
      const x1 = (x0 + 1) % gw;
      if (y0 < 0) y0 = 0; else if (y0 > gh - 1) y0 = gh - 1;
      const y1 = y0 + 1 > gh - 1 ? gh - 1 : y0 + 1;
      const s00 = (y0 * gw + x0) * 4, s10 = (y0 * gw + x1) * 4;
      const s01 = (y1 * gw + x0) * 4, s11 = (y1 * gw + x1) * 4;
      const w00 = (1 - wx) * (1 - wy), w10 = wx * (1 - wy);
      const w01 = (1 - wx) * wy,       w11 = wx * wy;
      const d = (y * size + x) * 4;
      img.data[d]     = src[s00]   * w00 + src[s10]   * w10 + src[s01]   * w01 + src[s11]   * w11;
      img.data[d + 1] = src[s00+1] * w00 + src[s10+1] * w10 + src[s01+1] * w01 + src[s11+1] * w11;
      img.data[d + 2] = src[s00+2] * w00 + src[s10+2] * w10 + src[s01+2] * w01 + src[s11+2] * w11;
      img.data[d + 3] = src[s00+3] * w00 + src[s10+3] * w10 + src[s01+3] * w01 + src[s11+3] * w11;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cvs;
}

/* Disc for a band, or null while loading/unavailable. Starts a background
 * refresh when missing or older than PROP_TTL_MS and re-renders when done.
 * `want` is the target canvas size in device pixels: discs are built per
 * size bucket from the cached grid, so the fullscreen view gets a sharp
 * high-resolution disc without re-downloading. */
function propDiscFor(band, want) {
  if (!propEnabled() || !band || !BAND_MHZ[band]) return null;
  let e = propCache[band];
  if (!e) e = propCache[band] = { ts: -Infinity, grid: null, discs: {}, loading: false };
  const fresh = Date.now() - e.ts < PROP_TTL_MS;
  if (!fresh && !e.loading) {
    e.loading = true;
    (async () => {
      try {
        const grid = await propFetchGrid(band);
        if (grid) {
          e.grid  = grid;
          e.discs = {};          /* re-projected on demand below */
          e.ts    = Date.now();
          renderRotors();
        } else {
          /* Failed: retry in 15 s while we have nothing to show yet
           * (e.g. server just restarted), else in 1 min */
          e.ts = Date.now() - PROP_TTL_MS + (e.disc ? 60000 : 15000);
        }
      } catch (err) { e.ts = Date.now() - PROP_TTL_MS + (e.disc ? 60000 : 15000); }
      e.loading = false;
    })();
  }
  if (!e.grid) return null;      /* nothing to show while the first fetch runs */
  /* Bucket the requested size to whole multiples of 360 px (max 1440) */
  const size = Math.min(1440, Math.max(PROP_DISC_SIZE,
               Math.ceil((want || PROP_DISC_SIZE) / 360) * 360));
  if (!e.discs[size])
    e.discs[size] = propBuildDisc(e.grid, size,
                                  (cfgCache && cfgCache.wind_lat) || 0,
                                  (cfgCache && cfgCache.wind_lon) || 0);
  return e.discs[size];
}

/* Per-rotor band choice — a rotor can list several bands (multi-band
 * antennas); the band chip on the card cycles through them. */
const propSel = {};   /* rotor name -> chosen band */

function propBandsFor(cfgR) {
  return (cfgR && cfgR.prop_band ? cfgR.prop_band.split(',') : [])
         .map(b => b.trim()).filter(b => BAND_MHZ[b]);
}

function propCurBand(name, cfgR) {
  const bands = propBandsFor(cfgR);
  if (!bands.length) return null;
  return bands.includes(propSel[name]) ? propSel[name] : bands[0];
}

function propCycleBand(name) {
  const cfgR = cfgCache ? (cfgCache.rotors || []).find(cr => cr.name === name) : null;
  const bands = propBandsFor(cfgR);
  if (bands.length < 2) return;
  const cur = propCurBand(name, cfgR);
  propSel[name] = bands[(bands.indexOf(cur) + 1) % bands.length];
  renderRotors();
}

/* ─── Rotor card gear + delete buttons ───────────────────────────────── */
function renderRotors() {
  if (!state.rotors.length) {
    noRotors.style.display=''; rotorGrid.style.display='none'; return;
  }
  noRotors.style.display='none'; rotorGrid.style.display='';

  /* Multi Control card: show when >1 rotor, always first */
  const wantMulti = state.rotors.length > 1;
  let multiCard = document.getElementById('rcard-multi');
  if (wantMulti && !multiCard) {
    multiCard = buildMultiCard();
    rotorGrid.insertBefore(multiCard, rotorGrid.firstChild);
  } else if (!wantMulti && multiCard) {
    multiCard.remove();
  }
  if (multiCard) updateMultiCanvas();

  state.rotors.forEach(r => {
    let card = document.getElementById('rcard-'+CSS.escape(r.name));
    if (!card) {
      card = document.createElement('div');
      card.className = 'card';
      card.id = 'rcard-'+CSS.escape(r.name);
      card.innerHTML = `
        <div class="card-title">
          <span class="rcard-name">${escHtml(r.name)}</span>
          <div class="card-actions">
            <span class="badge moving-badge" style="display:none"><span class="rotor-moving"></span></span>
            <span class="badge sim-badge" style="display:none;background:var(--orange);color:#fff">SIM</span>
            <span class="lock-icon" title="Locked by storm correction" style="display:none">${ICO_LOCK}</span>
            <button title="Enlarge" data-expand="${escHtml(r.name)}">${ICO_EXPAND}</button>
            <button title="Edit rotor" data-rotor="${escHtml(r.name)}">${ICO_GEAR}</button>
          </div>
        </div>
        <div class="rcard-az">
          <span class="rc-cur">—</span>
          <span class="rc-tgt" style="display:none"></span>
        </div>
        <div class="compass-wrap"><canvas class="compass" width="${CW}" height="${CW}"></canvas><button class="prop-chip" style="display:none" title="Switch overlay band"></button></div>
        <div class="rcard-status"></div>
        <button class="btn-stop" title="Stop rotor">${ICO_STOP} Stop</button>`;
      const cvs = card.querySelector('canvas');
      cvs.addEventListener('click',    e => onCompassClick(e,    cvs, r.name));
      cvs.addEventListener('dblclick', e => onCompassDblClick(e, cvs, r.name));
      card.querySelector('[data-expand]').addEventListener('click', () => showRotorExpand(r.name));
      card.querySelector('.prop-chip').addEventListener('click', e => { e.stopPropagation(); propCycleBand(r.name); });
      card.querySelector('[data-rotor]').addEventListener('click', () => requireAuth(() => showRotorDialog(r.name)));
      card.querySelector('.btn-stop').addEventListener('click', () => requireControlAuth(() => sendStop(r.name)));
      rotorGrid.appendChild(card);
    }
    const cvs      = card.querySelector('canvas');
    const badge    = card.querySelector('.moving-badge');
    const simBadge = card.querySelector('.sim-badge');
    const lockIcon = card.querySelector('.lock-icon');
    const stopBtn  = card.querySelector('.btn-stop');
    badge.style.display = r.moving ? '' : 'none';
    /* visibility (not display) so the button keeps its place at the bottom */
    if (stopBtn) stopBtn.style.visibility = r.has_data ? 'visible' : 'hidden';
    /* SIM badge + lock icon from config cache */
    const cfgR = cfgCache ? (cfgCache.rotors||[]).find(cr => cr.name === r.name) : null;
    if (simBadge) simBadge.style.display = (cfgR && cfgR.simulate) ? '' : 'none';
    if (lockIcon) {
      const correcting = state.wind && state.wind.correcting;
      /* Manager/admin override the storm block — no lock shown for them */
      const blocked = correcting && cfgR && cfgR.storm_enabled && !cfgR.always_controllable
                      && cfgCache && cfgCache.storm_block_manual && roleLevel() < 1;
      lockIcon.style.display = blocked ? '' : 'none';
    }
    const offset = cfgR ? (cfgR.offset || 0) : 0;
    const statusEl = card.querySelector('.rcard-status');
    if (statusEl) {
      if (!r.has_data) {
        statusEl.innerHTML = ICO_WARN + ' No connection';
        statusEl.className = 'rcard-status rcard-status-nodata';
      } else if (r.moving) {
        const tmMin = cfgR ? (cfgR.return_timeout_min || 0) : 0;
        const tmLg  = r.last_goto || 0;
        const tmCorr = !!(state.wind && state.wind.correcting);
        if (tmCorr && cfgR && cfgR.storm_enabled && cfgR.always_controllable && tmMin > 0 && tmLg > 0) {
          const remSec = tmMin * 60 - (Math.floor(Date.now() / 1000) - tmLg);
          if (remSec > 0) {
            const mm = Math.floor(remSec / 60), ss = remSec % 60;
            statusEl.textContent = `Moving… ↩ ${mm}:${String(ss).padStart(2,'0')}`;
            statusEl.className = 'rcard-status rcard-status-moving';
          } else {
            statusEl.textContent = 'Moving…';
            statusEl.className = 'rcard-status rcard-status-moving';
          }
        } else {
          statusEl.textContent = 'Moving…';
          statusEl.className = 'rcard-status rcard-status-moving';
        }
      } else {
        /* Return-to-storm countdown timer:
         * show when storm is correcting + rotor storm_enabled + always_controllable + timeout set + goto done */
        const timeoutMin   = cfgR ? (cfgR.return_timeout_min || 0) : 0;
        const lastGoto     = r.last_goto || 0;   /* unix seconds from SSE */
        const correcting   = !!(state.wind && state.wind.correcting);
        const stormEnabled = !!(cfgR && cfgR.storm_enabled);
        const alwaysCtrl   = !!(cfgR && cfgR.always_controllable);
        if (correcting && stormEnabled && alwaysCtrl && timeoutMin > 0 && lastGoto > 0) {
          const nowSec  = Math.floor(Date.now() / 1000);
          const elapsed = nowSec - lastGoto;
          const remSec  = timeoutMin * 60 - elapsed;
          if (remSec > 0) {
            const mm = Math.floor(remSec / 60);
            const ss = remSec % 60;
            statusEl.textContent = `↩ return in ${mm}:${String(ss).padStart(2,'0')}`;
            statusEl.className = 'rcard-status rcard-status-return';
          } else {
            statusEl.textContent = '';
            statusEl.className = 'rcard-status';
          }
        } else {
          statusEl.textContent = '';
          statusEl.className = 'rcard-status';
        }
      }
    }
    cvs.classList.toggle('no-data', !r.has_data);
    /* Propagation overlay: current band + chip to cycle multi-band rotors */
    const bands   = propEnabled() ? propBandsFor(cfgR) : [];
    const curBand = bands.length ? propCurBand(r.name, cfgR) : null;
    const chip    = card.querySelector('.prop-chip');
    if (chip) {
      chip.style.display = curBand ? '' : 'none';
      if (curBand) {
        const label = curBand + (bands.length > 1 ? ' ⇄' : '');
        if (chip.textContent !== label) chip.textContent = label;
        chip.classList.toggle('prop-chip-multi', bands.length > 1);
      }
    }
    /* Degrees above the rose — the rose stays clean */
    const curEl = card.querySelector('.rc-cur');
    const tgtEl = card.querySelector('.rc-tgt');
    if (curEl) curEl.textContent = r.has_data ? r.az.toFixed(1) + '°' : '—';
    if (tgtEl) {
      const t = (r.target >= 0) ? '→ ' + r.target.toFixed(1) + '°' : '';
      tgtEl.textContent = t;
      tgtEl.style.display = t ? '' : 'none';
    }
    sizeCompassCanvas(cvs);
    const propDisc = curBand ? propDiscFor(curBand, cvs.width) : null;
    drawCompass(cvs, r.az, r.target, r.has_data, false, offset, propDisc, true);
  });
  renderRotorExpand();   /* keep the fullscreen rotor view live */
  /* Card order follows the rotor order from the server (configurable
   * with the arrows in Settings → Rotors) */
  const want = (multiCard ? ['rcard-multi'] : [])
    .concat(state.rotors.map(r => 'rcard-' + CSS.escape(r.name)));
  const cur = [...rotorGrid.children].map(c => c.id);
  if (want.join('|') !== cur.join('|'))
    want.forEach(id => {
      const c = document.getElementById(id);
      if (c) rotorGrid.appendChild(c);
    });
  const names = state.rotors.map(r => 'rcard-'+CSS.escape(r.name));
  names.push('rcard-multi');   /* never remove the multi card here */
  rotorGrid.querySelectorAll('.card').forEach(c => { if (!names.includes(c.id)) c.remove(); });
}

/* ─── Fullscreen rotor view (one rotor, mainly for phones) ───────────── */
let expandedRotor = null;

function showRotorExpand(name) {
  closeRotorExpand();
  expandedRotor = name;
  const ov = document.createElement('div');
  ov.id = 'rotor-expand';
  ov.innerHTML = `
    <div class="rx-head">
      <span class="rx-name">${ICO_ANTENNA} ${escHtml(name)}</span>
      <button class="btn-icon rx-close" title="Close">${ICO_CLOSE}</button>
    </div>
    <div class="rx-az">
      <span class="rx-az-cur" id="rx-az-cur">—</span>
      <span class="rx-az-tgt" id="rx-az-tgt"></span>
    </div>
    <div class="rx-canvas-wrap">
      <canvas id="rx-canvas"></canvas>
      <button class="prop-chip rx-chip" style="display:none" title="Switch overlay band"></button>
    </div>
    <div class="rx-status" id="rx-status"></div>
    <button class="btn-stop rx-stop">${ICO_STOP} Stop</button>`;
  document.body.appendChild(ov);
  const cvs = ov.querySelector('#rx-canvas');
  cvs.addEventListener('click',    e => onCompassClick(e, cvs, name));
  cvs.addEventListener('dblclick', e => onCompassDblClick(e, cvs, name));
  ov.querySelector('.rx-close').addEventListener('click', closeRotorExpand);
  ov.querySelector('.rx-chip').addEventListener('click', () => propCycleBand(name));
  ov.querySelector('.rx-stop').addEventListener('click', () => requireControlAuth(() => sendStop(name)));
  window.addEventListener('resize', sizeRotorExpand);
  document.addEventListener('keydown', rxEscHandler);
  document.body.style.overflow = 'hidden';   /* no page scrollbar behind it */
  sizeRotorExpand();
}

function rxEscHandler(e) { if (e.key === 'Escape') closeRotorExpand(); }

function closeRotorExpand() {
  expandedRotor = null;
  const ov = document.getElementById('rotor-expand');
  if (ov) ov.remove();
  window.removeEventListener('resize', sizeRotorExpand);
  document.removeEventListener('keydown', rxEscHandler);
  document.body.style.overflow = '';
}

const RX_LANDSCAPE_MQ = '(orientation: landscape) and (max-height: 560px)';

function sizeRotorExpand() {
  const cvs = document.getElementById('rx-canvas');
  if (!cvs) return;
  /* Phone in landscape: rose left at full height, controls in a side column
   * (same media query as the CSS) */
  const land = window.matchMedia(RX_LANDSCAPE_MQ).matches;
  const sz  = land
    ? Math.max(160, Math.min(window.innerHeight - 24, window.innerWidth * 0.58))
    : Math.max(200, Math.min(window.innerWidth - 24, window.innerHeight - 210));
  const dpr = window.devicePixelRatio || 1;
  cvs.width = cvs.height = Math.round(sz * dpr);
  cvs.style.width = cvs.style.height = sz + 'px';
  /* Portrait: readout row spans exactly the rose width (two pills, 50/50);
   * landscape: it fills the side column */
  const az = document.querySelector('#rotor-expand .rx-az');
  if (az) az.style.width = land ? '' : sz + 'px';
  renderRotorExpand();
}

function renderRotorExpand() {
  if (!expandedRotor) return;
  const cvs = document.getElementById('rx-canvas');
  if (!cvs) return;
  const r = state.rotors.find(x => x.name === expandedRotor);
  if (!r) { closeRotorExpand(); return; }
  const cfgR    = cfgCache ? (cfgCache.rotors || []).find(cr => cr.name === r.name) : null;
  const offset  = cfgR ? (cfgR.offset || 0) : 0;
  const bands   = propEnabled() ? propBandsFor(cfgR) : [];
  const curBand = bands.length ? propCurBand(r.name, cfgR) : null;
  drawCompass(cvs, r.az, r.target, r.has_data, false, offset,
              curBand ? propDiscFor(curBand, cvs.width) : null, true);
  /* Azimuth readout above the rose (the rose itself stays clean) */
  const cur = document.getElementById('rx-az-cur');
  const tgt = document.getElementById('rx-az-tgt');
  if (cur) cur.textContent = r.has_data ? r.az.toFixed(1) + '°' : '—';
  if (tgt) {
    const t = (r.target >= 0) ? '→ ' + r.target.toFixed(1) + '°' : '';
    tgt.textContent = t;
    tgt.style.display = t ? '' : 'none';   /* no empty bordered pill */
  }
  const chip = document.querySelector('#rotor-expand .rx-chip');
  if (chip) {
    chip.style.display = curBand ? '' : 'none';
    if (curBand) {
      const label = curBand + (bands.length > 1 ? ' ⇄' : '');
      if (chip.textContent !== label) chip.textContent = label;
    }
  }
  const st = document.getElementById('rx-status');
  if (st) st.textContent = !r.has_data ? 'No connection' : (r.moving ? 'Moving…' : '');
}

/* ─── Settings modal ──────────────────────────────────────────────────── */
/* Gate: minimum role (0=user 1=manager 2=admin) */
function requireRole(min, callback) {
  if (roleLevel() >= min) { callback(); return; }
  showToast(roleLevel() >= 0
    ? 'Insufficient permissions — ' + ROLE_NAMES[min] + ' required'
    : 'Please login first', true);
}

/* Admin-only actions (account/server/SMTP management, reboot, shutdown) */
function requireAuth(callback) { requireRole(2, callback); }

/* Restart/reboot/shutdown: admin, or manager when perm_mgr_power is set */
function canPower() {
  const r = roleLevel();
  return r >= 2 || (r === 1 && !!(cfgCache && cfgCache.perm_mgr_power));
}
function requirePower(callback) {
  if (canPower()) { callback(); return; }
  showToast(roleLevel() >= 0 ? 'Insufficient permissions for restart / reboot / shutdown'
                             : 'Please login first', true);
}

/* Gate: any valid login allows rotor control (the server additionally
 * blocks role 0 while storm correction is active). */
function requireControlAuth(callback) {
  if (roleLevel() >= 0) { callback(); return; }
  showToast('Please login first', true);
}

document.getElementById('btn-settings').addEventListener('click', () => requireRole(1, () => showSettings()));

async function showSettings() {
  const cfg = await loadConfig();
  if (!cfg) { alert('Could not load config. Is the server running?'); return; }

  const needAuth = false; /* auth already done before opening */

  /* Build modal */
  const overlay = document.createElement('div');
  overlay.className = 'dlg-overlay';
  overlay.innerHTML = `
    <div class="sdlg">
      <div class="sdlg-header">
        <h2>${ICO_GEAR} Settings</h2>
        <button class="btn-icon" id="sdlg-close">${ICO_CLOSE}</button>
      </div>
      <div class="sdlg-tabs">
        <button class="sdlg-tab active" data-panel="rotors">Rotors</button>
        <button class="sdlg-tab" data-panel="server">Server</button>
        <button class="sdlg-tab" data-panel="wind">Meteo</button>
        <button class="sdlg-tab" data-panel="storm">Storm</button>
        <button class="sdlg-tab" data-panel="web">Web</button>
        <button class="sdlg-tab" data-panel="accounts">Accounts</button>
        <button class="sdlg-tab" data-panel="smtp">SMTP</button>
      </div>
      <div class="sdlg-body">
        <div class="sdlg-panel active" id="spanel-rotors"></div>
        <div class="sdlg-panel" id="spanel-server"></div>
        <div class="sdlg-panel" id="spanel-wind"></div>
        <div class="sdlg-panel" id="spanel-storm"></div>
        <div class="sdlg-panel" id="spanel-web"></div>
        <div class="sdlg-panel" id="spanel-accounts"></div>
        <div class="sdlg-panel" id="spanel-smtp"></div>
      </div>
      <div class="sdlg-footer">
        <button class="btn btn-cancel" id="sdlg-cancel">Close</button>
        <button class="btn" id="sdlg-save">Save &amp; restart server</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  /* Role gating: a manager (role 1) only gets the settings tabs their
   * permission checkboxes allow; server, web, accounts and SMTP are
   * admin territory. */
  if (roleLevel() < 2) {
    const hide = ['server', 'web', 'accounts', 'smtp'];
    if (!cfg.perm_mgr_rotors)    hide.push('rotors');
    if (!cfg.perm_mgr_meteo)     hide.push('wind');
    if (!cfg.perm_mgr_storm_cfg) hide.push('storm');
    for (const p of hide) {
      overlay.querySelector(`[data-panel="${p}"]`)?.remove();
      overlay.querySelector('#spanel-' + p)?.remove();
    }
    const firstTab = overlay.querySelector('.sdlg-tab');
    if (!firstTab) {
      overlay.remove();
      showToast('No settings permissions — ask an admin', true);
      return;
    }
    /* The default-active (Rotors) tab may have been removed */
    if (!overlay.querySelector('.sdlg-tab.active')) {
      firstTab.classList.add('active');
      overlay.querySelector('#spanel-' + firstTab.dataset.panel).classList.add('active');
    }
  }

  /* Tab switching */
  overlay.querySelectorAll('.sdlg-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      overlay.querySelectorAll('.sdlg-tab').forEach(t => t.classList.remove('active'));
      overlay.querySelectorAll('.sdlg-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('spanel-'+tab.dataset.panel).classList.add('active');
    });
  });

  /* Populate panels (only the ones this role may see still exist) */
  if (document.getElementById('spanel-rotors'))
    buildRotorsPanel(document.getElementById('spanel-rotors'), cfg);
  if (document.getElementById('spanel-wind'))
    buildWindPanel(document.getElementById('spanel-wind'), cfg);
  if (document.getElementById('spanel-storm'))
    buildStormPanel(document.getElementById('spanel-storm'), cfg);
  if (document.getElementById('spanel-server'))
    buildServerPanel(document.getElementById('spanel-server'), cfg);
  if (document.getElementById('spanel-web'))
    buildWebPanel(document.getElementById('spanel-web'), cfg);
  if (document.getElementById('spanel-accounts'))
    buildAccountsPanel(document.getElementById('spanel-accounts'), cfg);
  if (document.getElementById('spanel-smtp'))
    buildSmtpPanel(document.getElementById('spanel-smtp'), cfg);

  /* Close */
  const close = () => overlay.remove();
  overlay.querySelector('#sdlg-close').addEventListener('click', close);
  overlay.querySelector('#sdlg-cancel').addEventListener('click', close);
  /* Save */
  overlay.querySelector('#sdlg-save').addEventListener('click', async () => {
    const newCfg = collectSettings(overlay, cfg);
    const webPortChanged = (newCfg.web_port !== cfg.web_port);
    const r = await saveConfig(newCfg, true);
    if (r.ok) {
      cfgCache = newCfg;
      updatePropToggle();
      close();
      if (webPortChanged) {
        showPowerConfirm('Reboot required',
          `Web port changed to ${newCfg.web_port}. A reboot is required for this to take effect. Reboot now?`,
          async () => {
            await fetch('/api/reboot', { method: 'POST', headers: authHeader() });
            showToast('Rebooting…');
          });
      } else {
        showToast('Config saved. Server restarting…');
        fetchStatus();
      }
    } else if (r.status === 401) {
      showToast('Please login first', true);
    } else {
      showToast('Error saving config: ' + r.status, true);
    }
  });
}

/* ─── Rotors panel ────────────────────────────────────────────────────── */
function buildRotorsPanel(el, cfg) {
  const rotors = cfg.rotors || [];
  /* Rebuilds (after rotor add/edit/delete) would wipe unsaved propagation
   * inputs — carry their current values into cfg first */
  if (el.querySelector('#pr-en')) {
    cfg.prop_enabled = el.querySelector('#pr-en').checked ? 1 : 0;
    cfg.prop_watts   = parseInt(el.querySelector('#pr-watts').value) || 100;
    cfg.prop_mode    = el.querySelector('#pr-mode').value;
    cfg.prop_server  = el.querySelector('#pr-server').value.trim();
  }
  let html = `<div class="sf-grid" style="margin-bottom:14px">
    <div class="sf-section">Propagation overlay (VOACAP)</div>
    <label>Show on rotor compasses</label>
    <input id="pr-en" type="checkbox"${cfg.prop_enabled ? ' checked' : ''}>
    <label>TX power</label>
    <select id="pr-watts">
      ${[5,10,25,50,100,200,400,800,1500].map(w =>
        `<option value="${w}"${(cfg.prop_watts||100)==w?' selected':''}>${w} W</option>`).join('')}
    </select>
    <label>Mode</label>
    <select id="pr-mode">
      ${['CW','SSB','FT8','FT4','WSPR'].map(m =>
        `<option value="${m}"${(cfg.prop_mode||'CW')===m?' selected':''}>${m}</option>`).join('')}
    </select>
    <label>VOACAP server</label>
    <input id="pr-server" type="text" value="${escHtml(cfg.prop_server||'ohb.hamclock.app')}"
      placeholder="ohb.hamclock.app">
    <div class="sf-hint">Public server: <b>ohb.hamclock.app</b> — own server from
      setup_prop.sh: <b>127.0.0.1:8089</b>. Changing it refreshes all maps.</div>
    <label>Status</label>
    <div id="pr-status" class="prop-status">…</div>
    <div class="sf-hint">Hourly VOACAP coverage maps, centred on the meteo
      latitude/longitude. Pick a band per rotor (Edit → Band overlay).</div>
  </div>`;
  if (rotors.length === 0) {
    html += '<div class="empty-list">No rotors configured yet.</div>';
  } else {
    html += '<div class="rotor-list">';
    rotors.forEach((r, i) => {
      html += `<div class="rotor-list-item">
        <div><div class="rli-name">${escHtml(r.name)}</div>
          <div class="rli-sub">${escHtml(r.protocol||'YAESU')} · ${r.baud||9600} baud · offset ${r.offset||0}°${r.simulate ? ' · <span style="color:var(--orange)">simulate</span>' : ''}</div>
          <div class="rli-sub" style="font-size:10px;opacity:.6">${escHtml(r.by_path||'—')}${r.by_path ? '  ('+escHtml(r.name)+')' : ''}</div>
        </div>
        <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
          <button class="btn btn-cancel rl-move" title="Move up" data-up-rotor="${i}"${i === 0 ? ' disabled' : ''}>&#9650;</button>
          <button class="btn btn-cancel rl-move" title="Move down" data-down-rotor="${i}"${i === rotors.length - 1 ? ' disabled' : ''}>&#9660;</button>
          <button class="btn" style="padding:4px 10px;font-size:12px" data-edit-rotor="${i}">Edit</button>
          <button class="btn btn-cancel" style="padding:4px 10px;font-size:12px;color:var(--red)" data-del-rotor="${i}">Delete</button>
        </div>
      </div>`;
    });
    html += '</div>';
    html += '<div class="sf-hint" style="margin-top:6px">The order here is the card order on the dashboard — move with the arrows, then Save &amp; restart.</div>';
  }
  html += '<div class="rotor-list-add"><button class="btn" id="btn-add-rotor">+ Add rotor</button></div>';
  el.innerHTML = html;
  renderPropStatus();
  propPoll();

  /* Reorder: swap with the neighbour and rebuild (saved with Save & restart) */
  const swapRotors = (a, b) => {
    const t = cfg.rotors[a]; cfg.rotors[a] = cfg.rotors[b]; cfg.rotors[b] = t;
    buildRotorsPanel(el, cfg);
  };
  el.querySelectorAll('[data-up-rotor]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.upRotor);
      if (i > 0) swapRotors(i, i - 1);
    });
  });
  el.querySelectorAll('[data-down-rotor]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.downRotor);
      if (i < cfg.rotors.length - 1) swapRotors(i, i + 1);
    });
  });
  el.querySelectorAll('[data-edit-rotor]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.editRotor);
      showRotorEditDialog(cfg.rotors[idx], idx, cfg, (updated, i) => {
        if (i < 0) cfg.rotors.push(updated);
        else cfg.rotors[i] = updated;
        buildRotorsPanel(el, cfg);
      }, () => {
        const nm = cfg.rotors[idx].name;
        if (!confirm(`Delete rotor "${nm}"?`)) return;
        cfg.rotors.splice(idx, 1);
        cfg.num_rotors = cfg.rotors.length;
        buildRotorsPanel(el, cfg);
      });
    });
  });
  el.querySelectorAll('[data-del-rotor]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.delRotor);
      const name = cfg.rotors[idx].name;
      if (confirm(`Delete rotor "${name}"?`)) {
        cfg.rotors.splice(idx, 1);
        cfg.num_rotors = cfg.rotors.length;
        buildRotorsPanel(el, cfg);
      }
    });
  });
  el.querySelector('#btn-add-rotor').addEventListener('click', () => {
    showRotorEditDialog(null, -1, cfg, (updated) => {
      cfg.rotors.push(updated);
      cfg.num_rotors = cfg.rotors.length;
      buildRotorsPanel(el, cfg);
    });
  });
}

/* ─── Rotor edit dialog ───────────────────────────────────────────────── */
/* onDelete (optional): shown as a Delete button when editing an existing
 * rotor — deletion lives here instead of on the rotor card itself. */
/* Amateur bands a rotor's antenna can cover (Edit rotor → Bands) */
const ANT_BANDS = ['160m','80m','60m','40m','30m','20m','17m','15m','12m','10m',
                   '6m','4m','2m','70cm','23cm'];

async function showRotorEditDialog(rotor, idx, cfg, onSave, onDelete) {
  const devs = await loadDevices();
  const r = rotor || { name:'', by_path:'', protocol:'YAESU', baud:9600, offset:0,
                       storm_enabled:0, storm_offset:0, always_controllable:0, simulate:0,
                       return_timeout_min:0, pos_lat:0, pos_lon:0, map_line_len_m:0,
                       prop_band:'', bands:'' };

  /* Build device options; mark devices already used by another rotor with [name] */
  let devList = [...devs];
  /* Add stored by_path if not in live list (e.g. device temporarily disconnected) */
  if (r.by_path && !devList.includes(r.by_path)) devList.unshift(r.by_path);
  /* Normalize usb/usbv2 variants so config-stored paths match deduped API names */
  const normDev = s => s.replace(/-usbv2-/g, '-usb-');
  const devOptions = devList.map(d => {
    const existing = (cfg.rotors||[]).find(cr => normDev(cr.by_path) === normDev(d));
    const label = existing ? `${d}  [${existing.name}]` : d;
    return `<option value="${escHtml(d)}" ${d===r.by_path?'selected':''}>${escHtml(label)}</option>`;
  }).join('');

  const overlay = document.createElement('div');
  overlay.className = 'dlg-overlay';
  overlay.style.zIndex = '300';
  overlay.innerHTML = `
    <div class="dlg" style="width:min(520px,92vw)">
      <h3>${idx<0?'Add rotor':'Edit rotor'}</h3>
      <div class="re-form">
        <div class="re-field">
          <label>Name</label>
          <input id="re-name" type="text" value="${escHtml(r.name)}" placeholder="e.g. 2m yagi" maxlength="63">
        </div>
        <div class="re-section">Mode</div>
        <div class="re-field re-check">
          <label><input id="re-simulate" type="checkbox" ${r.simulate ? 'checked' : ''}> Simulate</label>
        </div>
        <div id="re-serial-fields" style="${r.simulate ? 'display:none' : ''}">
          <div class="re-field">
            <label>Device</label>
            <select id="re-device">
              <option value="">— select device —</option>
              ${devOptions}
            </select>
          </div>
          <div class="re-field">
            <label>Protocol</label>
            <select id="re-proto">
              <option value="YAESU"     ${r.protocol==='YAESU'?'selected':''}>YAESU (GS-232A/B)</option>
              <option value="PROSISTEL" ${r.protocol==='PROSISTEL'?'selected':''}>PROSISTEL (CBOX)</option>
            </select>
          </div>
          <div class="re-field">
            <label>Baud rate</label>
            <select id="re-baud">
              <option value="4800"  ${r.baud==4800  ? 'selected' : ''}>4800</option>
              <option value="9600"  ${r.baud==9600  ? 'selected' : ''}>9600</option>
              <option value="19200" ${r.baud==19200 ? 'selected' : ''}>19200</option>
              <option value="38400" ${r.baud==38400 ? 'selected' : ''}>38400</option>
            </select>
          </div>
        </div>
        <div class="re-field">
          <label>Heading offset</label>
          <input id="re-offset" type="number" min="-180" max="180" value="${r.offset||0}">
        </div>
        <div class="re-section">Storm monitor</div>
        <div class="re-row">
          <div class="re-field re-check">
            <label><input id="re-storm-en" type="checkbox" ${r.storm_enabled?'checked':''}> Include in storm</label>
          </div>
          <div class="re-field re-check">
            <label><input id="re-always" type="checkbox" ${r.always_controllable?'checked':''}> Always controllable</label>
          </div>
        </div>
        <div class="re-row">
          <div class="re-field">
            <label>Storm offset (°)</label>
            <input id="re-storm-off" type="number" min="-180" max="180" value="${r.storm_offset||0}">
          </div>
          <div class="re-field">
            <label>Return timeout</label>
            <select id="re-return-timeout">
              <option value="0"   ${(r.return_timeout_min||0)===0  ?'selected':''}>Off</option>
              <option value="1"   ${r.return_timeout_min===1  ?'selected':''}>1 min</option>
              <option value="5"   ${r.return_timeout_min===5  ?'selected':''}>5 min</option>
              <option value="10"  ${r.return_timeout_min===10 ?'selected':''}>10 min</option>
              <option value="15"  ${r.return_timeout_min===15 ?'selected':''}>15 min</option>
              <option value="30"  ${r.return_timeout_min===30 ?'selected':''}>30 min</option>
              <option value="60"  ${r.return_timeout_min===60 ?'selected':''}>60 min</option>
              <option value="120" ${r.return_timeout_min===120?'selected':''}>120 min</option>
            </select>
          </div>
        </div>
        <div class="re-hint">Return to storm position after this idle time (requires Always controllable + active storm)</div>
        <div class="re-section">Bands</div>
        <div class="re-field">
          <label>Antenna bands</label>
          <div class="pb-grid">
            ${ANT_BANDS.map(b => {
              const on = (r.bands || '').split(',').includes(b);
              return `<label class="pb-chk"><input type="checkbox" data-bd="${b}"${on ? ' checked' : ''}> ${b}</label>`;
            }).join('')}
          </div>
        </div>
        <div class="re-hint">Bands this antenna covers. The Windows client selects this rotor
          when N1MM switches to one of them (Follow N1MM band). None checked: the band
          overlay bands are used, then the bands in the rotor name (e.g. "10m_40m").</div>
        <div class="re-section">Propagation</div>
        <div class="re-field">
          <label>Band overlay</label>
          <div class="pb-grid">
            ${Object.keys(BAND_MHZ).map(b => {
              const on = (r.prop_band || '').split(',').includes(b);
              return `<label class="pb-chk"><input type="checkbox" data-pb="${b}"${on ? ' checked' : ''}> ${b}</label>`;
            }).join('')}
          </div>
        </div>
        <div class="re-hint">Shows the VOACAP coverage map inside the compass (enable the
          overlay under Settings → Rotors). With more than one band checked, a band
          button on the card switches between them.</div>
        <div class="re-section">Map</div>
        <div class="re-row">
          <div class="re-field">
            <label>Latitude (°)</label>
            <input id="re-pos-lat" type="number" step="0.000001" value="${r.pos_lat||0}">
          </div>
          <div class="re-field">
            <label>Longitude (°)</label>
            <input id="re-pos-lon" type="number" step="0.000001" value="${r.pos_lon||0}">
          </div>
          <div class="re-field">
            <label>Line length (km)</label>
            <input id="re-line-len" type="number" min="0.001" step="0.001" value="${(r.map_line_len_m || 15)/1000}">
          </div>
        </div>
        <div class="re-hint">Mast GPS position (decimal degrees), and the length of the direction line in km — all shown on the Map tab</div>
      </div>
      <div class="dlg-btns" style="margin-top:16px">
        ${idx >= 0 && onDelete ? `<button class="btn btn-cancel" id="re-delete"
          style="margin-right:auto;color:var(--red);border-color:var(--red)">
          ${ICO_TRASH} Delete</button>` : ''}
        <button class="btn" id="re-save">${idx<0?'Add':'Save'}</button>
        <button class="btn btn-cancel" id="re-cancel">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const delBtn = overlay.querySelector('#re-delete');
  if (delBtn) delBtn.addEventListener('click', () => {
    overlay.remove();
    onDelete();
  });

  const sel = overlay.querySelector('#re-device');

  const simChk     = overlay.querySelector('#re-simulate');
  const serialFlds = overlay.querySelector('#re-serial-fields');
  if (simChk) simChk.addEventListener('change', () => {
    serialFlds.style.display = simChk.checked ? 'none' : '';
  });

  overlay.querySelector('#re-cancel').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#re-save').addEventListener('click', () => {
    const simulate = overlay.querySelector('#re-simulate').checked ? 1 : 0;
    const byPath = simulate ? '' : sel.value;
    const updated = {
      name:               overlay.querySelector('#re-name').value.trim(),
      by_path:            byPath,
      protocol:           overlay.querySelector('#re-proto').value,
      baud:               parseInt(overlay.querySelector('#re-baud').value),
      offset:             parseInt(overlay.querySelector('#re-offset').value)||0,
      simulate:           simulate,
      storm_enabled:      overlay.querySelector('#re-storm-en').checked ? 1 : 0,
      storm_offset:       parseInt(overlay.querySelector('#re-storm-off').value)||0,
      always_controllable: overlay.querySelector('#re-always').checked ? 1 : 0,
      return_timeout_min:  parseInt(overlay.querySelector('#re-return-timeout').value) || 0,
      pos_lat:            parseFloat(overlay.querySelector('#re-pos-lat').value) || 0,
      pos_lon:            parseFloat(overlay.querySelector('#re-pos-lon').value) || 0,
      map_line_len_m:     (parseFloat(overlay.querySelector('#re-line-len').value) * 1000) || 15,
      prop_band:          [...overlay.querySelectorAll('[data-pb]')]
                            .filter(c => c.checked).map(c => c.dataset.pb).join(','),
      bands:              [...overlay.querySelectorAll('[data-bd]')]
                            .filter(c => c.checked).map(c => c.dataset.bd).join(','),
      serial:             r.serial || ''
    };
    if (!updated.name) { alert('Name is required.'); return; }
    overlay.remove();
    onSave(updated, idx);
  });
}

async function showRotorDialog(name) {
  const cfg = await loadConfig();
  if (!cfg) return;
  const idx = (cfg.rotors||[]).findIndex(r => r.name === name);
  if (idx < 0) return;
  showRotorEditDialog(cfg.rotors[idx], idx, cfg, async (updated, i) => {
    cfg.rotors[i] = updated;
    cfg.num_rotors = cfg.rotors.length;
    const r = await saveConfig(cfg, true);
    if (r.ok) { showToast('Rotor saved. Server restarting…'); }
    else if (r.status===401) showToast('Please login first', true);
    else showToast('Save failed: ' + r.status, true);
  }, () => confirmDeleteRotor(name));
}

async function confirmDeleteRotor(name) {
  if (!confirm(`Delete rotor "${name}"? This cannot be undone.`)) return;
  const cfg = await loadConfig();
  if (!cfg) return;
  cfg.rotors = (cfg.rotors||[]).filter(r => r.name !== name);
  cfg.num_rotors = cfg.rotors.length;
  const r = await saveConfig(cfg, true);
  if (r.ok) { showToast('Rotor deleted. Server restarting…'); }
  else if (r.status===401) showToast('Please login first', true);
  else showToast('Delete failed: ' + r.status, true);
}

/* ─── Server panel ────────────────────────────────────────────────────── */
function buildServerPanel(el, cfg) {
  el.innerHTML = `<div class="sf-grid">
    <div class="sf-section">Version</div>
    <label>Software</label>
    <button class="btn" id="sp-update" style="justify-self:start">Check for updates…</button>
    <div class="sf-section">Network</div>
    <label>Command port</label>    <input id="sp-cmd"     type="number" value="${cfg.cmd_port||12040}">
    <label>Broadcast port 2</label><input id="sp-bcast2"  type="number" value="${cfg.bcast_port2||0}">
    <div class="sf-hint">Secondary broadcast port (0=off, 13011–13015)</div>
    <label>Broadcast address</label><input id="sp-baddr"  type="text"   value="${escHtml(cfg.bcast_addr||'255.255.255.255')}">
    <div class="sf-section">Timing</div>
    <label>Idle interval (ms)</label>  <input id="sp-idle"  type="number" value="${cfg.idle_ms||1000}">
    <label>Moving interval (ms)</label><input id="sp-mov"   type="number" value="${cfg.moving_ms||200}">
    <div class="sf-section">Log</div>
    <label>Log file</label><span class="sf-readonly">${escHtml(cfg.logfile||'—')}</span>
    <div class="sf-hint">The server keeps the last 24 hours automatically; older entries are pruned hourly</div>
    <label>Clear log</label>
    <button class="btn btn-cancel" id="sp-log-clear" style="justify-self:start">Clear history…</button>
    <div class="sf-hint">Removes all entries from the server log file permanently</div>
    ${roleLevel() >= 2 ? `<div class="sf-section">Reset</div>
    <label>Defaults</label>
    <button class="btn btn-cancel" id="sp-reset" style="justify-self:start;color:var(--red)">Reset to defaults…</button>
    <div class="sf-hint">Wipes rotors, accounts and all other settings</div>` : ''}
  </div>`;

  if (roleLevel() >= 2) el.querySelector('#sp-reset').addEventListener('click', showReset);
  el.querySelector('#sp-update').addEventListener('click', () => showUpdate());
  el.querySelector('#sp-log-clear').addEventListener('click', () => {
    requireAuth(() => {
      showPowerConfirm(
        'Clear server log',
        'All entries in the server log file will be permanently deleted from disk. This cannot be undone.',
        async () => {
          const r = await fetch('/api/log/clear', { method: 'POST', headers: authHeader() });
          if (r.ok) {
            logEntries = []; logFetchedSince = 0;
            if (logPanelOpen) { renderLogView(); }
            updateLogBtnDot();
            showToast('Server log cleared');
          } else if (r.status === 401) {
            showToast('Admin login required', true);
          } else {
            showToast('Failed to clear log: ' + r.status, true);
          }
        }
      );
    });
  });
}

/* ─── Wind panel ──────────────────────────────────────────────────────── */
function makeIntervalOpts(vals, cur) {
  return vals.map(function(v) {
    return '<option value="' + v + '"' + (cur == v ? ' selected' : '') + '>' + v + ' min</option>';
  }).join('');
}

const WIND_SRC_LABELS = {
  ecowitt:   'Ecowitt (local weather station)',
  openmeteo: 'Open-Meteo (internet, free)',
  yrno:      'Yr.no (internet, free)',
  owm:       'OpenWeatherMap (internet, API key)',
  wapi:      'WeatherAPI (internet, API key)',
};

function buildWindPanel(el, cfg) {
  const intvOpts = makeIntervalOpts([5,10,15,30,60], cfg.wind_interval_min||15);
  const ALL_SRC  = Object.keys(WIND_SRC_LABELS);

  /* Enabled sources in priority order: wind_priority CSV, or migrated from
   * the old wind_source + Ecowitt-fallback pair (pre-2.13 servers) */
  let enabled = (cfg.wind_priority || '').split(',')
                  .map(s => s.trim()).filter(s => ALL_SRC.includes(s));
  if (!enabled.length) {
    enabled = [ALL_SRC.includes(cfg.wind_source) ? cfg.wind_source : 'openmeteo'];
    if (cfg.wind_source === 'ecowitt' && ALL_SRC.includes(cfg.wind_ecowitt_fallback))
      enabled.push(cfg.wind_ecowitt_fallback);
  }
  /* Display order: enabled first (priority order), then the unused sources */
  let order = enabled.concat(ALL_SRC.filter(s => !enabled.includes(s)));

  el.innerHTML = `<div class="sf-grid">
    <div class="sf-section">Wind monitor</div>
    <label>Enable wind monitor</label>
    <input id="wp-en" type="checkbox"${cfg.wind_enabled?' checked':''}>

    <div class="sf-section">Source priority</div>
    <div class="prio-wrap" id="wp-prio"></div>
    <div class="sf-hint" style="grid-column:1/-1">Checked sources are used, top one first.
      When a source stops delivering, the next takes over; a higher source that
      resumes wins back automatically.</div>
    <label>Fallback after (min)</label>
    <input id="wp-fbmin" type="number" min="1" value="${cfg.wind_ecowitt_fallback_min||5}">
    <div class="sf-hint">Minutes without data before the next source takes over</div>

    <div class="sf-section">Internet sources — location &amp; interval</div>
    <label>Latitude</label>
    <input id="wp-lat" type="number" step="0.0001" value="${cfg.wind_lat||0}">
    <label>Longitude</label>
    <input id="wp-lon" type="number" step="0.0001" value="${cfg.wind_lon||0}">
    <label>Fetch interval</label>
    <select id="wp-intv">${intvOpts}</select>
    <div class="sf-hint">Used by Open-Meteo, Yr.no, OpenWeatherMap and WeatherAPI.
      Open-Meteo and Yr.no need no further settings.</div>

    <div class="sf-section">OpenWeatherMap</div>
    <label>API key</label>
    <input id="wp-owm" type="text" value="${escHtml(cfg.wind_owm_apikey||'')}">
    <div class="sf-hint">Free key via openweathermap.org</div>

    <div class="sf-section">WeatherAPI</div>
    <label>API key</label>
    <input id="wp-wapi" type="text" value="${escHtml(cfg.wind_wapi_apikey||'')}">
    <div class="sf-hint">Free key via weatherapi.com</div>

    <div class="sf-section">Ecowitt</div>
    <label>Listen port</label>
    <input id="wp-eco-port" type="number" value="${cfg.wind_ecowitt_port||49199}">
    <label>PASSKEY</label>
    <input id="wp-eco-pk" type="text" value="${escHtml(cfg.wind_ecowitt_passkey||'')}">
    <div class="sf-hint">Leave empty to accept all incoming pushes</div>
    <label>Wind force correction (%)</label>
    <input id="wp-eco-corr" type="number" min="50" max="300" value="${cfg.wind_ecowitt_correction||100}">
    <div class="sf-hint">100 = no correction. Example: reads 3 Bft, actual is 5 Bft → enter 167</div>

    <div class="sf-section">Ecowitt forwarding</div>
    <label>Forward host</label>
    <input id="wp-fwd-host" type="text" value="${escHtml(cfg.wind_ecowitt_fwd_host||'')}">
    <label>Forward port</label>
    <input id="wp-fwd-port" type="number" value="${cfg.wind_ecowitt_fwd_port||0}">
    <label>Forward path</label>
    <input id="wp-fwd-path" type="text" value="${escHtml(cfg.wind_ecowitt_fwd_path||'/')}">
    <label>Forward PASSKEY</label>
    <input id="wp-fwd-pk" type="text" value="${escHtml(cfg.wind_ecowitt_fwd_passkey||'')}">
  </div>`;

  function renderPrio() {
    const wrap = el.querySelector('#wp-prio');
    const prioCsv = order.filter(s => enabled.includes(s)).join(',');
    wrap.dataset.prio = prioCsv;
    let n = 0;
    wrap.innerHTML = order.map((s, i) => {
      const on  = enabled.includes(s);
      const num = on ? ++n : null;
      return `<div class="prio-row${on ? '' : ' prio-off'}" data-src="${s}">
        <input type="checkbox" class="prio-use"${on ? ' checked' : ''} title="Use this source">
        <span class="prio-num">${on ? num : '–'}</span>
        <span class="prio-name">${WIND_SRC_LABELS[s]}${on && num === 1
          ? ' <span class="prio-primary">PRIMARY</span>' : ''}</span>
        <span class="prio-btns">
          <button type="button" class="prio-up"${i === 0 ? ' disabled' : ''}>▲</button>
          <button type="button" class="prio-down"${i === order.length-1 ? ' disabled' : ''}>▼</button>
        </span>
      </div>`;
    }).join('');
    wrap.querySelectorAll('.prio-row').forEach((row, i) => {
      row.querySelector('.prio-use').addEventListener('change', e => {
        const s = row.dataset.src;
        enabled = e.target.checked
          ? order.filter(x => enabled.includes(x) || x === s)
          : enabled.filter(x => x !== s);
        renderPrio();
      });
      row.querySelector('.prio-up').addEventListener('click', () => {
        if (i > 0) { [order[i-1], order[i]] = [order[i], order[i-1]]; renderPrio(); }
      });
      row.querySelector('.prio-down').addEventListener('click', () => {
        if (i < order.length-1) { [order[i], order[i+1]] = [order[i+1], order[i]]; renderPrio(); }
      });
    });
  }
  renderPrio();
}

/* ─── Storm panel ─────────────────────────────────────────────────────── */
function makeOpts(vals, cur) {
  return vals.map(function(v) {
    return '<option value="' + v + '"' + (cur == v ? ' selected' : '') + '>' + v + ' min</option>';
  }).join('');
}

function buildStormPanel(el, cfg) {
  el.innerHTML = '<div class="sf-grid">'
    + '<div class="sf-section">Thresholds</div>'
    + '<label>Wind force threshold</label>'
    + '<input id="stp-thr" type="number" min="0" max="12" value="' + (cfg.storm_threshold_bft||7) + '">'
    + '<div class="sf-hint">Beaufort (0–12)</div>'
    + '<label>Sustain before on</label>'
    + '<select id="stp-sus">' + makeOpts([1,2,5,10,15,30,60], cfg.storm_sustain_min||5)  + '</select>'
    + '<label>Sustain before off</label>'
    + '<select id="stp-rel">' + makeOpts([1,2,5,10,15,30,60], cfg.storm_release_min||10) + '</select>'
    + '<label>Correction interval</label>'
    + '<select id="stp-intv">' + makeOpts([5,10,15,30,60], cfg.storm_interval_min||15)    + '</select>'
    + '<div class="sf-section">GOTO blocking</div>'
    + '<label>Block manual GOTO</label>'
    + '<input id="stp-blk" type="checkbox"' + (cfg.storm_block_manual ? ' checked' : '') + '>'
    + '<div class="sf-hint">Blocks N1MM GOTO during storm correction (unless "always controllable" per rotor; admin is always allowed)</div>'
    + '</div>';
}

/* ─── Web panel ───────────────────────────────────────────────────────── */
function buildWebPanel(el, cfg) {
  /* Legacy passwords: still accepted for login when present (pre-2.14
   * installs), but no longer manageable here — accounts replace them.
   * They are cleared automatically once the first admin account exists. */
  const legacy = cfg.web_password_set || cfg.web_view_password_set;
  el.innerHTML = `<div class="sf-grid">
    <div class="sf-section">Web interface</div>
    <label>Port</label><input id="webp-port" type="number" value="${cfg.web_port||80}">
    <label>Session timeout</label>
    <div style="display:flex;align-items:center;gap:6px">
      <input id="webp-timeout" type="number" min="5" max="480" step="5" value="${cfg.session_timeout_min||60}" style="width:70px">
      <span style="font-size:12px;color:var(--text2)">minutes (5–480)</span>
    </div>
    <div class="sf-section">Access</div>
    <div class="sf-hint" style="grid-column:1/-1">
      Access is managed with <b>accounts</b> (Accounts tab).${legacy
        ? ' Legacy passwords from an earlier version are still active; they are' +
          ' removed automatically as soon as an admin account is created.'
        : ''}</div>
  </div>`;
}

/* ─── Accounts panel (admin only) ─────────────────────────────────────── */
function buildAccountsPanel(el, cfg) {
  const pc = k => (cfg[k] ? ' checked' : '');
  el.innerHTML = `<div class="sf-grid">
    <div class="sf-section">Accounts</div>
    <div class="sf-hint" style="grid-column:1/-1">
      <b>Admin</b>: everything · <b>Manager</b> and <b>User</b>: see the
      permission checkboxes below. New accounts get a temporary password by
      e-mail — or set one yourself. <b>Edit</b> changes an account's e-mail,
      role or password.</div>
    <div class="rotor-list" id="acc-list" style="grid-column:1/-1"></div>
    <div class="sf-section">Add account</div>
    <label>Username</label><input id="acc-name" type="text" maxlength="31" autocomplete="off">
    <label>E-mail</label><input id="acc-email" type="email" autocomplete="off" placeholder="user@example.com">
    <label>Role</label>
    <select id="acc-role">
      <option value="0">User</option>
      <option value="1">Manager</option>
      <option value="2">Admin</option>
    </select>
    <label>Password</label><input id="acc-pw" type="text" maxlength="63" autocomplete="off"
      placeholder="(empty = mail a temporary password)" style="font-family:monospace">
    <label></label><button class="btn" id="acc-add" style="justify-self:start">Add account</button>
    <div class="sf-hint">With a password the account is created directly and ready to
      log in. Left empty, a temporary password is e-mailed (SMTP tab must be
      enabled) — without mailing it is shown here once.</div>

    <div class="sf-section">Manager permissions</div>
    <label>Storm mode on/off/activate</label><input id="pm-storm-toggle" type="checkbox"${pc('perm_mgr_storm_toggle')}>
    <label>Edit rotor settings</label><input id="pm-rotors" type="checkbox"${pc('perm_mgr_rotors')}>
    <label>Edit meteo settings</label><input id="pm-meteo" type="checkbox"${pc('perm_mgr_meteo')}>
    <label>Edit storm settings</label><input id="pm-storm-cfg" type="checkbox"${pc('perm_mgr_storm_cfg')}>
    <label>Rotor control during storm</label><input id="pm-storm-control" type="checkbox"${pc('perm_mgr_storm_control')}>
    <label>Clear server log</label><input id="pm-logclear" type="checkbox"${pc('perm_mgr_logclear')}>
    <label>Restart / reboot / shutdown</label><input id="pm-power" type="checkbox"${pc('perm_mgr_power')}>

    <div class="sf-section">User permissions</div>
    <label>Rotor control</label><input id="pu-control" type="checkbox"${pc('perm_user_control')}>
    <label>Rotor control during storm</label><input id="pu-storm" type="checkbox"${pc('perm_user_storm')}>
    <div class="sf-hint" style="grid-column:1/-1">Permissions apply per role (not per
      account) and are saved with “Save &amp; restart server”.</div>
  </div>`;

  async function userAction(payload) {
    const r = await fetch('/api/users', { method: 'POST',
      headers: {'Content-Type':'application/json', ...authHeader()},
      body: JSON.stringify(payload) });
    if (r.status === 401) { sessionExpired(); return null; }
    if (!r.ok) { showToast('Account action failed (' + r.status + ')', true); return null; }
    return r.json();
  }

  function showTempPw(name, d) {
    if (d.mailed) { showToast('Mail sent to the account’s e-mail address'); return; }
    const dlg = document.createElement('div');
    dlg.className = 'dlg-overlay';
    dlg.style.zIndex = '460';
    dlg.innerHTML = `
      <div class="dlg">
        <h3>Temporary password</h3>
        <p style="font-size:13px;color:var(--text2);margin-bottom:10px">
          No mail was sent (SMTP disabled or no e-mail address). Pass this
          temporary password on to <b>${escHtml(name)}</b> — it must be
          changed at first login and is shown only once.</p>
        <div style="font-family:monospace;font-size:20px;font-weight:700;
             text-align:center;background:var(--bg);border:1px solid var(--border);
             border-radius:6px;padding:12px">${escHtml(d.temp_pw || '')}</div>
        <div class="dlg-btns"><button class="btn" id="tpw-ok">OK</button></div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#tpw-ok').addEventListener('click', () => dlg.remove());
  }

  async function refresh() {
    let users = [];
    try {
      const r = await fetch('/api/users', { headers: authHeader() });
      /* Stale token (e.g. web service restarted): the accounts still exist —
       * show the login screen instead of a misleading empty list */
      if (r.status === 401) { sessionExpired(); return; }
      if (r.ok) { const d = await r.json(); users = d.users || d; }
    } catch (e) {}
    const list = el.querySelector('#acc-list');
    list.innerHTML = users.length ? ''
      : '<div class="empty-list">No accounts yet</div>';
    users.forEach(u => {
      const row = document.createElement('div');
      row.className = 'rotor-list-item';
      row.innerHTML = `
        <div style="flex:1;min-width:0">
          <div class="rli-name">${escHtml(u.name)}
            <span class="prio-primary">${ROLE_NAMES[u.role] || '?'}</span>
            ${u.must_change ? '<span class="prio-primary" style="background:var(--orange)">TEMP PW</span>' : ''}
          </div>
          <div class="rli-sub">${u.email ? escHtml(u.email) : '(no e-mail)'}</div>
        </div>
        <button class="btn pw-save-btn acc-edit" title="Edit e-mail, role or password">Edit</button>
        <button class="btn pw-save-btn acc-reset" title="Mail a new temporary password">Reset PW</button>
        <button class="btn-clear-pw acc-del">Delete</button>`;
      row.querySelector('.acc-edit').addEventListener('click', () => showEditAccount(u));
      row.querySelector('.acc-reset').addEventListener('click', async () => {
        if (!confirm(`Reset the password of '${u.name}' and mail a new temporary one?`)) return;
        const d = await userAction({action:'reset', name:u.name});
        if (d) { showTempPw(u.name, d); refresh(); }
      });
      row.querySelector('.acc-del').addEventListener('click', async () => {
        if (confirm(`Delete account '${u.name}'?`) &&
            await userAction({action:'delete', name:u.name})) refresh();
      });
      list.appendChild(row);
    });
  }

  /* Edit dialog: e-mail, role and (optionally) a manually set password */
  function showEditAccount(u) {
    const dlg = document.createElement('div');
    dlg.className = 'dlg-overlay';
    dlg.style.zIndex = '460';
    dlg.innerHTML = `
      <div class="dlg" style="max-width:380px">
        <h3>Edit account — ${escHtml(u.name)}</h3>
        <div class="sf-grid">
          <label>E-mail</label><input id="ea-email" type="email" autocomplete="off"
            value="${escHtml(u.email || '')}" placeholder="user@example.com">
          <label>Role</label>
          <select id="ea-role">
            ${[0,1,2].map(n => `<option value="${n}"${u.role===n?' selected':''}>${ROLE_NAMES[n]}</option>`).join('')}
          </select>
          <label>New password</label><input id="ea-pw" type="text" maxlength="63"
            autocomplete="off" placeholder="(unchanged)" style="font-family:monospace">
        </div>
        <div class="pw-error" id="ea-error"></div>
        <div class="dlg-btns">
          <button class="btn btn-cancel" id="ea-cancel">Cancel</button>
          <button class="btn" id="ea-save">Save</button>
        </div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#ea-cancel').addEventListener('click', () => dlg.remove());
    dlg.querySelector('#ea-save').addEventListener('click', async () => {
      const email = dlg.querySelector('#ea-email').value.trim();
      const role  = parseInt(dlg.querySelector('#ea-role').value);
      const pw    = dlg.querySelector('#ea-pw').value;
      const err   = dlg.querySelector('#ea-error');
      if (pw && pw.length < 4) { err.textContent = 'Password too short (min. 4 characters)'; return; }
      const payload = {action:'update', name:u.name, role, email};
      if (pw) payload.password = pw;
      if (await userAction(payload)) {
        dlg.remove();
        showToast(`Account '${u.name}' updated`);
        refresh();
      }
    });
  }

  el.querySelector('#acc-add').addEventListener('click', async () => {
    const name  = el.querySelector('#acc-name').value.trim();
    const email = el.querySelector('#acc-email').value.trim();
    const role  = parseInt(el.querySelector('#acc-role').value);
    const pw    = el.querySelector('#acc-pw').value;
    if (!name) { showToast('Username is required', true); return; }
    if (pw && pw.length < 4) { showToast('Password too short (min. 4 characters)', true); return; }
    const payload = {action:'add', name, email, role};
    if (pw) payload.password = pw;
    const d = await userAction(payload);
    if (d) {
      el.querySelector('#acc-name').value  = '';
      el.querySelector('#acc-email').value = '';
      el.querySelector('#acc-pw').value    = '';
      if (pw) showToast(`Account '${name}' created`);
      else    showTempPw(name, d);
      refresh();
    }
  });

  refresh();
}

/* ─── SMTP panel (admin only) ─────────────────────────────────────────── */
function buildSmtpPanel(el, cfg) {
  el.innerHTML = `<div class="sf-grid">
    <div class="sf-section">SMTP server</div>
    <label>Enable mail notifications</label>
    <input id="sm-en" type="checkbox"${cfg.smtp_enabled?' checked':''}>
    <label>Host</label><input id="sm-host" type="text" value="${escHtml(cfg.smtp_host||'')}" placeholder="smtp.example.com">
    <label>Port</label><input id="sm-port" type="number" value="${cfg.smtp_port||587}">
    <label>Security</label>
    <select id="sm-sec">
      ${['starttls','ssl','none'].map(s =>
        `<option value="${s}"${(cfg.smtp_security||'starttls')===s?' selected':''}>${s.toUpperCase()}</option>`).join('')}
    </select>
    <label>Username</label><input id="sm-user" type="text" value="${escHtml(cfg.smtp_user||'')}" autocomplete="off">
    <label>Password</label><input id="sm-pass" type="password" autocomplete="new-password"
      placeholder="${cfg.smtp_pass_set ? '(unchanged)' : ''}">
    <label>From</label><input id="sm-from" type="text" value="${escHtml(cfg.smtp_from||'')}">
    <div class="sf-hint">Empty = username</div>
    <label>To</label><input id="sm-to" type="text" value="${escHtml(cfg.smtp_to||'')}">
    <div class="sf-hint">Comma-separated recipients</div>
    <div class="sf-section">Links in mails</div>
    <label>Server URL</label><input id="sm-url" type="text"
      value="${escHtml(cfg.web_base_url||'')}" placeholder="${escHtml(location.origin)}">
    <div class="sf-hint">Public address of this dashboard, e.g. http://yourdomain.com
      or https://www.yourdomain.com:8080 — added as a login/dashboard link to all mails</div>
    <div class="sf-section">Send mail on</div>
    <label>Storm correction on/off</label><input id="sm-ev-storm" type="checkbox"${cfg.smtp_ev_storm?' checked':''}>
    <label>Wind source fallback</label><input id="sm-ev-fb" type="checkbox"${cfg.smtp_ev_fallback?' checked':''}>
    <label>Rotor connection lost/restored</label><input id="sm-ev-rotor" type="checkbox"${cfg.smtp_ev_rotor?' checked':''}>
    <label>Server start</label><input id="sm-ev-start" type="checkbox"${cfg.smtp_ev_start?' checked':''}>
    <div class="sf-section">Test</div>
    <label></label><button class="btn" id="sm-test" style="justify-self:start">Send test mail</button>
    <div class="sf-hint" id="sm-test-result" style="grid-column:1/-1"></div>
  </div>`;

  el.querySelector('#sm-test').addEventListener('click', async () => {
    const v = id => el.querySelector('#'+id).value;
    const res = el.querySelector('#sm-test-result');
    res.textContent = 'Sending test mail…';
    try {
      const r = await fetch('/api/smtp-test', { method: 'POST',
        headers: {'Content-Type':'application/json', ...authHeader()},
        body: JSON.stringify({
          smtp_host: v('sm-host'), smtp_port: parseInt(v('sm-port'))||587,
          smtp_security: v('sm-sec'), smtp_user: v('sm-user'),
          smtp_pass: v('sm-pass'), smtp_from: v('sm-from'), smtp_to: v('sm-to') })});
      const d = r.ok ? await r.json() : {ok:0, detail:'HTTP '+r.status};
      res.textContent = d.ok ? '✓ Test mail sent — check the inbox'
                             : '✗ Failed: ' + (d.detail || d.error || 'unknown error');
    } catch (e) {
      res.textContent = '✗ Failed: ' + e;
    }
  });
}

/* ─── Collect all settings from the modal ────────────────────────────── */
function collectSettings(overlay, baseCfg) {
  const g  = id => { const el = overlay.querySelector('#'+id); return el ? el.value : ''; };
  const gi = id => parseInt(g(id)) || 0;
  const gf = id => parseFloat(g(id)) || 0;
  const gc = id => { const el = overlay.querySelector('#'+id); return el && el.checked ? 1 : 0; };

  return Object.assign({}, baseCfg, {
    /* Server */
    cmd_port:     gi('sp-cmd')   || 12040,
    bcast_port2:  gi('sp-bcast2'),
    bcast_addr:   g('sp-baddr')  || '255.255.255.255',
    idle_ms:      gi('sp-idle')  || 1000,
    moving_ms:    gi('sp-mov')   || 200,
    logfile:      baseCfg.logfile || '',
    /* Wind — priority list (CSV, highest first) kept in #wp-prio dataset */
    wind_enabled:             gc('wp-en'),
    wind_priority:            (overlay.querySelector('#wp-prio') || {dataset:{}}).dataset.prio || 'openmeteo',
    wind_source:              (((overlay.querySelector('#wp-prio') || {dataset:{}}).dataset.prio
                                || 'openmeteo').split(',')[0]) || 'openmeteo',
    wind_lat:                 gf('wp-lat'),
    wind_lon:                 gf('wp-lon'),
    wind_interval_min:        gi('wp-intv')       || 15,
    wind_owm_apikey:          g('wp-owm'),
    wind_wapi_apikey:         g('wp-wapi'),
    wind_serial_device:       baseCfg.wind_serial_device || '',
    wind_serial_baud:         baseCfg.wind_serial_baud   || 19200,
    wind_udp_port:            baseCfg.wind_udp_port      || 0,
    wind_ecowitt_port:        gi('wp-eco-port')   || 49199,
    wind_ecowitt_passkey:     g('wp-eco-pk'),
    wind_ecowitt_fallback:    '',   /* replaced by wind_priority */
    wind_ecowitt_fallback_min:gi('wp-fbmin')      || 5,
    wind_ecowitt_correction:  gi('wp-eco-corr')   || 100,
    wind_ecowitt_fwd_host:    g('wp-fwd-host'),
    wind_ecowitt_fwd_port:    gi('wp-fwd-port'),
    wind_ecowitt_fwd_path:    g('wp-fwd-path')    || '/',
    wind_ecowitt_fwd_passkey: g('wp-fwd-pk'),
    /* Storm */
    storm_threshold_bft: gi('stp-thr')  || 7,
    storm_sustain_min:   gi('stp-sus')  || 5,
    storm_release_min:   gi('stp-rel')  || 10,
    storm_interval_min:  gi('stp-intv') || 15,
    storm_block_manual:  gc('stp-blk'),
    /* Web */
    web_port:            gi('webp-port')    || 80,
    session_timeout_min: gi('webp-timeout') || 60,
    /* passwords are saved separately via their own Save buttons */
    /* Rotors — managed in rotors panel, already in baseCfg */
    num_rotors: baseCfg.rotors ? baseCfg.rotors.length : baseCfg.num_rotors
  },
  /* Propagation overlay — only when the Rotors panel exists */
  overlay.querySelector('#pr-en') ? {
    prop_enabled: gc('pr-en'),
    prop_watts:   gi('pr-watts') || 100,
    prop_mode:    g('pr-mode') || 'CW',
    prop_server:  g('pr-server').trim() || 'ohb.hamclock.app',
  } : {},
  /* Role permissions — only when the (admin-only) Accounts panel exists */
  overlay.querySelector('#pm-storm-toggle') ? {
    perm_mgr_storm_toggle:  gc('pm-storm-toggle'),
    perm_mgr_rotors:        gc('pm-rotors'),
    perm_mgr_meteo:         gc('pm-meteo'),
    perm_mgr_storm_cfg:     gc('pm-storm-cfg'),
    perm_mgr_storm_control: gc('pm-storm-control'),
    perm_mgr_logclear:      gc('pm-logclear'),
    perm_mgr_power:         gc('pm-power'),
    perm_user_control:      gc('pu-control'),
    perm_user_storm:        gc('pu-storm'),
  } : {},
  /* SMTP — only when the (admin-only) panel exists; empty password = keep stored */
  overlay.querySelector('#sm-host') ? {
    smtp_enabled:     gc('sm-en'),
    smtp_host:        g('sm-host'),
    smtp_port:        gi('sm-port') || 587,
    smtp_security:    g('sm-sec') || 'starttls',
    smtp_user:        g('sm-user'),
    smtp_pass:        g('sm-pass'),
    smtp_from:        g('sm-from'),
    smtp_to:          g('sm-to'),
    web_base_url:     g('sm-url').trim(),
    smtp_ev_storm:    gc('sm-ev-storm'),
    smtp_ev_fallback: gc('sm-ev-fb'),
    smtp_ev_rotor:    gc('sm-ev-rotor'),
    smtp_ev_start:    gc('sm-ev-start'),
  } : {});
}

/* ─── Toast notification ──────────────────────────────────────────────── */
function showToast(msg, isError) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = `position:fixed;bottom:20px;left:50%;transform:translateX(-50%);
    background:${isError?'var(--red)':'var(--green)'};color:#fff;padding:10px 20px;
    border-radius:6px;font-size:14px;z-index:999;pointer-events:none;
    box-shadow:0 2px 8px rgba(0,0,0,.4)`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ─── Theme toggle ───────────────────────────────────────────────────── */
function applyTheme(light) {
  document.body.classList.toggle('light', light);
  const btn = document.getElementById('btn-theme');
  if (btn) btn.innerHTML = light ? ICO_MOON : ICO_SUN;
  /* Keep the mobile browser chrome (address bar) in the theme colour */
  const meta = document.getElementById('meta-theme');
  if (meta) meta.content = light ? '#ffffff' : '#252525';
}

(function initTheme() {
  const stored = localStorage.getItem('theme');
  const preferLight = stored ? stored === 'light'
                             : window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(preferLight);
})();

document.getElementById('btn-log').addEventListener('click', () => toggleLogPanel());
document.getElementById('btn-status').addEventListener('click', toggleStatusPanel);
document.getElementById('prop-toggle-cb').addEventListener('change', e => setPropOn(e.target.checked));

document.getElementById('btn-theme').addEventListener('click', () => {
  const light = !document.body.classList.contains('light');
  applyTheme(light);
  localStorage.setItem('theme', light ? 'light' : 'dark');
  /* Redraw canvases with new theme colours */
  renderRotors();
  renderWindRose();
  if (activeTab() === 'map') renderActiveMap();
});

/* ─── Header menus ───────────────────────────────────────────────────────
 * Desktop: dedicated account (👤) and power (⏻) buttons, each with its own
 * small menu. Mobile: the hamburger bundles everything. */
function openHeaderMenu(anchorBtn, html) {
  const existing = document.getElementById('main-menu-popup');
  if (existing) {
    const same = existing.dataset.anchor === anchorBtn.id;
    existing.remove();
    if (same) return null;              /* second click on same button = toggle off */
  }
  const popup = document.createElement('div');
  popup.id = 'main-menu-popup';
  popup.className = 'power-popup';
  popup.dataset.anchor = anchorBtn.id;
  popup.innerHTML = html;
  document.body.appendChild(popup);
  const rect = anchorBtn.getBoundingClientRect();
  popup.style.top   = (rect.bottom + 6) + 'px';
  popup.style.right = Math.max(6, window.innerWidth - rect.right) + 'px';
  setTimeout(() => document.addEventListener('click', function h(e) {
    if (!popup.contains(e.target) &&
        !e.target.closest('#btn-power,#btn-account,#btn-hamburger')) popup.remove();
    document.removeEventListener('click', h);
  }), 10);
  return popup;
}

/* Account section: signed-in header + change password + logout, or login */
function accountItemsHtml() {
  const isControl = !!(viewToken || authToken);
  const hasAnyPw  = controlRequired || authRequired;
  let items = '';
  if (isControl) {
    items += `<div class="pp-user">${ICO_USER} <b>${escHtml(userName || 'Logged in')}</b>` +
             `<span class="pp-role">${ROLE_NAMES[userRole] || 'User'}</span></div>`;
    items += `<button class="pp-btn" id="mm-chpw">${ICO_LOCK} Change password</button>`;
    items += `<button class="pp-btn pp-logout" id="mm-logout">${ICO_LOGOUT} Logout</button>`;
  } else if (hasAnyPw) {
    items += `<button class="pp-btn pp-login" id="mm-login">${ICO_LOGIN} Login</button>`;
  }
  return items;
}

function wireAccountItems(popup, close) {
  popup.querySelector('#mm-login')?.addEventListener('click', () => {
    close(); showLogin(null, '', false, true);
  });
  popup.querySelector('#mm-chpw')?.addEventListener('click', () => {
    close(); showChangePassword(false);
  });
  popup.querySelector('#mm-logout')?.addEventListener('click', () => {
    close();
    authToken = ''; viewToken = ''; userRole = -1; userName = '';
    clearAuthStorage();
    location.reload();
  });
}

/* Power section: restart rotor service / reboot / shutdown (admin only) */
function powerItemsHtml() {
  return `<button class="pp-btn pp-restart"  id="mm-restart">${ICO_RESTART} Restart server</button>` +
         `<button class="pp-btn pp-reboot"   id="mm-reboot">${ICO_REBOOT} Reboot system</button>` +
         `<button class="pp-btn pp-shutdown" id="mm-shutdown">${ICO_SHUTDOWN} Shutdown system</button>`;
}

function wirePowerItems(popup, close) {
  popup.querySelector('#mm-restart')?.addEventListener('click', () => {
    close();
    requirePower(() => showPowerConfirm('Restart server',
      'Restart the rotor server service? The web interface stays up.', async () => {
      await fetch('/api/restart', { method:'POST', headers: authHeader() });
      showToast('Restarting server…');
    }));
  });
  popup.querySelector('#mm-reboot')?.addEventListener('click', () => {
    close();
    requirePower(() => showPowerConfirm('Reboot', 'Reboot the system?', async () => {
      await fetch('/api/reboot', { method:'POST', headers: authHeader() });
      showToast('Rebooting…');
    }));
  });
  popup.querySelector('#mm-shutdown')?.addEventListener('click', () => {
    close();
    requirePower(() => showPowerConfirm('Shutdown', 'Shut down the system?', async () => {
      await fetch('/api/shutdown', { method:'POST', headers: authHeader() });
      showToast('Shutting down…');
    }));
  });
}

/* Desktop account button: open login directly when logged out */
document.getElementById('btn-account').addEventListener('click', () => {
  const isControl = !!(viewToken || authToken);
  const hasAnyPw  = controlRequired || authRequired;
  if (!isControl) {
    document.getElementById('main-menu-popup')?.remove();
    if (hasAnyPw) showLogin(null, '', false, true);
    else showToast('No accounts configured — everyone has full access');
    return;
  }
  const popup = openHeaderMenu(document.getElementById('btn-account'), accountItemsHtml());
  if (popup) wireAccountItems(popup, () => popup.remove());
});

/* Desktop power button */
document.getElementById('btn-power').addEventListener('click', () => {
  /* Button stays visible as connection indicator; the menu needs canPower() */
  if (!canPower()) {
    document.getElementById('main-menu-popup')?.remove();
    requirePower(() => {});             /* shows the matching toast */
    return;
  }
  const popup = openHeaderMenu(document.getElementById('btn-power'), powerItemsHtml());
  if (popup) wirePowerItems(popup, () => popup.remove());
});

/* Mobile hamburger: one menu bundling log / theme / settings + account + power */
document.getElementById('btn-hamburger').addEventListener('click', () => {
  const light = document.body.classList.contains('light');
  let items = '';
  if (canSeeLog())
    items += `<button class="pp-btn" id="mm-status">${ICO_STATUS} Status</button>` +
             `<button class="pp-btn" id="mm-log">${ICO_TERMINAL} Server log</button>`;
  items += `<button class="pp-btn" id="mm-theme">${light ? ICO_MOON + ' Dark theme'
                                                         : ICO_SUN  + ' Light theme'}</button>`;
  if (roleLevel() >= 1)
    items += `<button class="pp-btn" id="mm-settings">${ICO_GEAR} Settings</button>`;
  if (propConfigured())
    items += `<button class="pp-btn" id="mm-prop">${ICO_ANTENNA} VOACAP overlay: ${propOn ? 'on' : 'off'}</button>`;
  if (pwaPrompt)
    items += `<button class="pp-btn" id="mm-install">${ICO_DOWNLOAD} Install app</button>`;
  if (updateWaits())
    items += `<button class="pp-btn btn-update" id="mm-update">Update</button>`;
  const acc = accountItemsHtml();
  if (acc) items += `<div class="pp-divider"></div>` + acc;
  if (canPower()) items += `<div class="pp-divider"></div>` + powerItemsHtml();

  const popup = openHeaderMenu(document.getElementById('btn-hamburger'), items);
  if (!popup) return;
  const close = () => popup.remove();
  popup.querySelector('#mm-status')?.addEventListener('click', () => { close(); toggleStatusPanel(); });
  popup.querySelector('#mm-log')?.addEventListener('click', () => { close(); toggleLogPanel(); });
  popup.querySelector('#mm-theme')?.addEventListener('click', () => {
    close(); document.getElementById('btn-theme').click();
  });
  popup.querySelector('#mm-install')?.addEventListener('click', () => { close(); installApp(); });
  popup.querySelector('#mm-update')?.addEventListener('click', () => { close(); showUpdate(); });
  popup.querySelector('#mm-prop')?.addEventListener('click', () => { close(); setPropOn(!propOn); });
  popup.querySelector('#mm-settings')?.addEventListener('click', () => {
    close(); document.getElementById('btn-settings').click();
  });
  wireAccountItems(popup, close);
  wirePowerItems(popup, close);
});

function showPowerConfirm(title, message, onConfirm) {
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.innerHTML = `
    <div class="dlg">
      <h3>${title}</h3>
      <p style="margin:12px 0;color:var(--text2);font-size:13px">${message}</p>
      <div class="dlg-btns">
        <button class="btn pp-confirm-ok">${title}</button>
        <button class="btn btn-cancel pp-confirm-cancel">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.pp-confirm-cancel').addEventListener('click', () => dlg.remove());
  dlg.querySelector('.pp-confirm-ok').addEventListener('click', () => { dlg.remove(); onConfirm(); });
}

function authHeader() {
  const tok = authToken || viewToken;
  return tok ? { 'Authorization': 'Bearer ' + tok } : {};
}

/* ─── Reset to defaults ──────────────────────────────────────────────── */
function showReset() {
  document.getElementById('dlg-reset')?.remove();
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.id = 'dlg-reset';
  dlg.innerHTML = `
    <div class="dlg">
      <h3>Reset to defaults</h3>
      <p class="upd-text" role="status">This permanently wipes all rotors, accounts, settings, weather history
        and the log. It cannot be undone. The software and its version stay.<br><br>
        On the Raspberry Pi image the network settings are wiped as well and the setup wizard opens again.
        On other installations everybody has full access until you create an account.</p>
      <label class="upd-text" for="reset-word">Type RESET to confirm</label>
      <input id="reset-word" type="text" autocomplete="off" autocapitalize="characters" style="width:100%;
        margin:6px 0 14px;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:5px">
      <div class="dlg-btns">
        <button class="btn reset-go" style="background:var(--red);border-color:var(--red);color:#fff" disabled>Reset</button>
        <button class="btn btn-cancel reset-close">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  const word = dlg.querySelector('#reset-word'), go = dlg.querySelector('.reset-go');
  const text = dlg.querySelector('.upd-text');
  dlg.querySelector('.reset-close').addEventListener('click', () => dlg.remove());
  word.addEventListener('input', () => { go.disabled = word.value.trim() !== 'RESET'; });
  word.focus();
  go.addEventListener('click', async () => {
    go.disabled = true;
    try {
      const r = await fetch('/api/reset', { method: 'POST', headers: authHeader(),
                                            body: JSON.stringify({ confirm: word.value.trim() }) });
      if (!r.ok) {
        text.textContent = r.status === 401 ? 'Admin login required' : await r.text();
        go.disabled = false;
        return;
      }
      const wizard = (await r.json()).wizard;
      dlg.querySelector('label').remove(); word.remove(); go.remove();
      dlg.querySelector('.reset-close').remove();
      clearAuthStorage();
      if (wizard) {
        text.innerHTML = 'Resetting. The Pi restarts and the setup wizard opens in a few minutes:<br><br>' +
          'With a network cable: <b>http://rotorserver.local/</b><br>' +
          'Without: Wi-Fi network <b>RotorServer-Setup</b>, password <b>rotorserver</b>';
      } else {
        text.textContent = 'Resetting… This page reloads by itself.';
        setTimeout(() => location.reload(), 12000);
      }
    } catch (e) { text.textContent = 'The server cannot be reached.'; go.disabled = false; }
  });
}

/* ─── Software update ─────────────────────────────────────────────────────
 * The server looks for a newer version every 6 hours. While there is one,
 * "Update" blinks in the menu bar (admins only, they can install it). */
const UPDATE_NOTES = 'https://raw.githubusercontent.com/PA5DJ/rotorserver/main/CHANGELOG.md';
let updateInfo = null;

function updateWaits() { return roleLevel() >= 2 && !!(updateInfo && updateInfo.available); }

function updateUpdateBtn() {
  const btn = document.getElementById('btn-update');
  if (btn) btn.style.display = updateWaits() ? '' : 'none';
  document.getElementById('btn-hamburger')?.classList.toggle('btn-update-waits', updateWaits());
}

async function fetchUpdate(check) {
  const r = await fetch('/api/update' + (check ? '?check=1' : ''), { headers: authHeader() });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  updateInfo = await r.json();
  updateUpdateBtn();
  return updateInfo;
}

function versionNewer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/* CHANGELOG.md: "## 2.17.0" headings with "- " items; only the newer versions */
function updateNotesHtml(text, installed) {
  let html = '', show = false, list = false;
  const endList = () => { if (list) html += '</ul>'; list = false; };
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^## (\d+\.\d+\.\d+)/);
    if (h) {
      endList();
      show = versionNewer(h[1], installed);
      if (show) html += `<b>Version ${h[1]}</b>`;
    } else if (show && line.startsWith('- ')) {
      if (!list) html += '<ul>';
      list = true;
      html += `<li>${escHtml(line.slice(2))}</li>`;
    }
  }
  endList();
  return html;
}

async function showUpdate() {
  if (roleLevel() < 2) { showToast('Admin login required', true); return; }
  document.getElementById('dlg-update')?.remove();
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.id = 'dlg-update';
  dlg.innerHTML = `
    <div class="dlg">
      <h3>Update</h3>
      <p class="upd-text" role="status">Looking for a new version…</p>
      <div class="upd-notes"></div>
      <progress class="upd-bar" max="100" aria-label="Progress of the update" style="display:none"></progress>
      <div class="dlg-btns">
        <button class="btn upd-go" style="display:none">Install</button>
        <button class="btn btn-cancel upd-close">Close</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  const text = dlg.querySelector('.upd-text'), go = dlg.querySelector('.upd-go');
  const notes = dlg.querySelector('.upd-notes'), bar = dlg.querySelector('.upd-bar');
  dlg.querySelector('.upd-close').addEventListener('click', () => dlg.remove());

  const follow = async () => {
    if (!dlg.isConnected) return;
    go.style.display = 'none';
    notes.innerHTML = '';
    bar.style.display = '';
    let u = null;
    try { u = await fetchUpdate(false); } catch (e) { /* restarting right now */ }
    if (u && u.failed) {
      bar.style.display = 'none';
      go.style.display = u.available ? '' : 'none';
      text.textContent = 'The update failed: ' + (u.step || 'unknown reason');
      return;
    }
    if (u) {
      bar.value = u.percent;
      text.textContent = u.percent >= 100 ? 'The update is finished.' : `${u.step || 'Starting'}… (${u.percent}%)`;
      if (u.percent >= 100) { setTimeout(() => location.reload(), 2500); return; }
    }
    setTimeout(follow, 1000);
  };

  go.addEventListener('click', async () => {
    go.style.display = 'none';
    try {
      const r = await fetch('/api/update', { method: 'POST', headers: authHeader() });
      if (r.ok) { follow(); return; }
      text.textContent = r.status === 401 ? 'Please login first' : await r.text();
    } catch (e) { text.textContent = 'The server cannot be reached.'; }
    go.style.display = '';
  });

  let u;
  try { u = await fetchUpdate(true); }
  catch (e) { text.textContent = 'The server cannot be reached.'; return; }
  if (!u.failed && u.percent > 0 && u.percent < 100) { follow(); return; }
  if (!u.check_ok) { text.textContent = `Installed: ${u.version}. GitHub cannot be reached right now.`; return; }
  if (!u.available) { text.textContent = `You have the newest version, ${u.version}.`; return; }
  text.textContent = `Installed: ${u.version}. New: ${u.newest}. Settings and accounts are kept. ` +
    'The rotor server restarts during the update.' +
    (u.possible ? '' : ' The updater is not installed on this machine yet: run update.sh once by hand.');
  go.style.display = u.possible ? '' : 'none';
  try {
    const r = await fetch(UPDATE_NOTES);
    if (r.ok) notes.innerHTML = updateNotesHtml(await r.text(), u.version);
  } catch (e) { /* no list of changes: the update still works */ }
}

document.getElementById('btn-update').addEventListener('click', showUpdate);
fetchUpdate(false).catch(() => {});
setTimeout(() => fetchUpdate(false).catch(() => {}), 60 * 1000);
setInterval(() => fetchUpdate(false).catch(() => {}), 15 * 60 * 1000);

/* ─── Session heartbeat ──────────────────────────────────────────────── */
/* Sends a lightweight request every 10 minutes to keep the token alive.
 * On 401 (idle timeout expired): clear tokens and show login screen. */
function sessionExpired() {
  authToken = ''; viewToken = ''; userRole = -1; userName = '';
  clearAuthStorage();
  showToast('Session expired — please log in again', true);
  setTimeout(() => location.reload(), 2000);
}

async function heartbeat() {
  if (!authToken && !viewToken) return;
  try {
    const r = await fetch('/api/heartbeat', { method: 'POST', headers: authHeader() });
    if (r.status === 401) sessionExpired();
  } catch(e) { /* network error — ignore, SSE will handle disconnect */ }
}

setInterval(heartbeat, 10 * 60 * 1000); /* every 10 minutes */

/* ─── Deep links ─────────────────────────────────────────────────────── */
/* ?tab=rotors|meteo|map opens that tab directly; ?view=grid|satellite picks
 * the map view (and implies tab=map). Example: /?tab=map&view=satellite */
(function () {
  const q    = new URLSearchParams(location.search);
  const view = q.get('view');
  let   tab  = q.get('tab');
  if (view === 'grid' || view === 'satellite') {
    mapView = view;
    if (!tab) tab = 'map';
  }
  if (tab) {
    const btn = document.querySelector(`.tab[data-tab="${tab}"]`);
    if (btn) btn.click();
  }
})();

/* ─── First-run setup ─────────────────────────────────────────────────── */
/* Shown once when no authentication is configured at all: create the first
 * admin account (or skip and keep the dashboard open for everyone). */
function showFirstRunSetup() {
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.style.zIndex = '450';
  dlg.innerHTML = `
    <div class="dlg" style="max-width:380px">
      <h3>Welcome — first-time setup</h3>
      <p style="font-size:13px;color:var(--text2);margin-bottom:12px">
        No accounts or passwords are configured yet, so everyone on the network
        has full admin access. Create an <b>admin account</b> to secure this
        rotor server (more accounts and roles can be added later under
        Settings → Accounts).</p>
      <input id="fr-name" type="text" placeholder="Admin username" autocomplete="off"
             style="margin-bottom:8px">
      <input id="fr-email" type="email" placeholder="E-mail address (for password recovery)"
             autocomplete="off" style="margin-bottom:8px">
      <input id="fr-pw" type="password" placeholder="Password" autocomplete="new-password">
      <div style="height:8px"></div>
      <input id="fr-pw2" type="password" placeholder="Repeat password" autocomplete="new-password">
      <div class="pw-error" id="fr-error"></div>
      <div class="dlg-btns">
        <button class="btn btn-cancel" id="fr-skip">Skip — keep open</button>
        <button class="btn" id="fr-create">Create admin account</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);

  dlg.querySelector('#fr-skip').addEventListener('click', () => {
    localStorage.setItem('setup_skipped', '1');
    dlg.remove();
  });
  dlg.querySelector('#fr-create').addEventListener('click', async () => {
    const name  = dlg.querySelector('#fr-name').value.trim();
    const email = dlg.querySelector('#fr-email').value.trim();
    const pw    = dlg.querySelector('#fr-pw').value;
    const pw2   = dlg.querySelector('#fr-pw2').value;
    const err   = dlg.querySelector('#fr-error');
    if (!name || !pw) { err.textContent = 'Username and password are required'; return; }
    if (!email || !email.includes('@')) {
      err.textContent = 'A valid e-mail address is required (password recovery)'; return;
    }
    if (pw !== pw2)   { err.textContent = 'Passwords do not match'; return; }
    const r = await fetch('/api/users', { method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({action:'add', name, email, role:2, password: pw}) });
    if (!r.ok) { err.textContent = 'Could not create account (' + r.status + ')'; return; }
    /* Log straight in with the new account */
    const lr = await fetch('/api/login', { method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({username: name, password: pw}) });
    if (lr.ok) {
      const d = await lr.json();
      userRole = d.role; viewToken = d.token; authToken = d.token;
      sessionStorage.setItem('user_role', String(d.role));
      sessionStorage.setItem('view_token', d.token);
      sessionStorage.setItem('auth_token', d.token);
    }
    dlg.remove();
    showToast('Admin account created — logged in as ' + name);
    fetchStatus();
    /* No mail settings yet? Offer to configure SMTP right away — password
     * resets and notifications depend on it. */
    const cfg = await loadConfig();
    if (cfg && (!cfg.smtp_enabled || !cfg.smtp_host))
      showSmtpSetup(cfg, email);
  });
}

/* ─── First-run SMTP setup popup ──────────────────────────────────────── */
function showSmtpSetup(cfg, adminEmail) {
  const dlg = document.createElement('div');
  dlg.className = 'dlg-overlay';
  dlg.style.zIndex = '450';
  dlg.innerHTML = `
    <div class="dlg" style="max-width:420px;width:min(420px,92vw)">
      <h3>Set up mail (SMTP)</h3>
      <p style="font-size:13px;color:var(--text2);margin-bottom:12px">
        Mail is used for account passwords, password recovery and storm/rotor
        notifications. You can change this later under Settings → SMTP.</p>
      <div class="sf-grid">
        <label>Host</label><input id="fs-host" type="text" placeholder="smtp.example.com">
        <label>Port</label><input id="fs-port" type="number" value="587">
        <label>Security</label>
        <select id="fs-sec">
          <option value="starttls" selected>STARTTLS</option>
          <option value="ssl">SSL</option>
          <option value="none">NONE</option>
        </select>
        <label>Username</label><input id="fs-user" type="text" autocomplete="off">
        <label>Password</label><input id="fs-pass" type="password" autocomplete="new-password">
        <label>From</label><input id="fs-from" type="text" placeholder="(empty = username)">
        <label>Notify to</label><input id="fs-to" type="text" value="${escHtml(adminEmail || '')}">
        <label>Server URL</label><input id="fs-url" type="text"
          value="${escHtml((cfg && cfg.web_base_url) || location.origin)}">
      </div>
      <div class="sf-hint" style="margin-top:4px">The server URL is added as a
        login link to account and notification mails.</div>
      <div class="pw-error" id="fs-error"></div>
      <div class="dlg-btns">
        <button class="btn btn-cancel" id="fs-skip">Skip for now</button>
        <button class="btn btn-cancel" id="fs-test">Test</button>
        <button class="btn" id="fs-save">Save</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  const v = id => dlg.querySelector('#' + id).value;
  const smtpFields = () => ({
    smtp_enabled: 1,
    smtp_host: v('fs-host').trim(),
    smtp_port: parseInt(v('fs-port')) || 587,
    smtp_security: v('fs-sec'),
    smtp_user: v('fs-user').trim(),
    smtp_pass: v('fs-pass'),
    smtp_from: v('fs-from').trim(),
    smtp_to:   v('fs-to').trim(),
    web_base_url: v('fs-url').trim(),
  });
  dlg.querySelector('#fs-skip').addEventListener('click', () => dlg.remove());
  dlg.querySelector('#fs-test').addEventListener('click', async () => {
    const err = dlg.querySelector('#fs-error');
    err.textContent = 'Sending test mail…';
    try {
      const r = await fetch('/api/smtp-test', { method: 'POST',
        headers: {'Content-Type':'application/json', ...authHeader()},
        body: JSON.stringify(smtpFields()) });
      const d = r.ok ? await r.json() : {ok:0, detail:'HTTP ' + r.status};
      err.textContent = d.ok ? '✓ Test mail sent' : '✗ ' + (d.detail || 'failed');
    } catch (e) { err.textContent = '✗ ' + e; }
  });
  dlg.querySelector('#fs-save').addEventListener('click', async () => {
    const err = dlg.querySelector('#fs-error');
    const f = smtpFields();
    if (!f.smtp_host || !f.smtp_to) { err.textContent = 'Host and recipient are required'; return; }
    const base = cfgCache || cfg || await loadConfig() || {};
    const r = await saveConfig(Object.assign({}, base, f, {
      num_rotors: base.rotors ? base.rotors.length : base.num_rotors || 0
    }), true);
    if (r.ok) {
      dlg.remove();
      showToast('SMTP configured — server restarting…');
    } else {
      err.textContent = 'Could not save (' + r.status + ')';
    }
  });
}

/* ─── Install as app (PWA) ───────────────────────────────────────────────
 * Over HTTPS (or localhost) Chrome fires beforeinstallprompt → we show our
 * own install banner. Over plain HTTP on the LAN Chrome won't, so Android
 * users get a banner explaining "⋮ → Add to home screen" instead.
 * "Later" hides the banner for 14 days (localStorage pwa_dismissed). */
let pwaPrompt = null;
const PWA_SNOOZE_MS = 14 * 24 * 3600 * 1000;

function pwaIsInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true;
}

function pwaSnoozed() {
  try { return Date.now() - (parseInt(localStorage.getItem('pwa_dismissed')) || 0) < PWA_SNOOZE_MS; }
  catch (e) { return false; }
}

function showInstallBanner(manual) {
  if (pwaIsInstalled() || pwaSnoozed() || document.getElementById('pwa-banner')) return;
  const b = document.createElement('div');
  b.id = 'pwa-banner';
  b.className = 'pwa-banner';
  b.innerHTML = `<img src="icons/icon-192.png" alt="">
    <div class="pwa-text"><b>Install N1MM Rotor app</b>
      <span>${manual ? 'Chrome menu ⋮ → <b>Add to home screen</b>'
                     : 'Open the rotor control as an app from your home screen'}</span></div>
    ${manual ? '' : '<button class="btn" id="pwa-install">Install</button>'}
    <button class="btn btn-cancel" id="pwa-later">Later</button>`;
  document.body.appendChild(b);
  b.querySelector('#pwa-later').onclick = () => {
    try { localStorage.setItem('pwa_dismissed', String(Date.now())); } catch (e) {}
    b.remove();
  };
  b.querySelector('#pwa-install')?.addEventListener('click', installApp);
}

async function installApp() {
  document.getElementById('pwa-banner')?.remove();
  if (!pwaPrompt) { showToast('Use the browser menu → Add to home screen'); return; }
  pwaPrompt.prompt();
  await pwaPrompt.userChoice.catch(() => {});
  pwaPrompt = null;
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();                 /* use our own banner instead of the mini-infobar */
  pwaPrompt = e;
  showInstallBanner(false);
});
window.addEventListener('appinstalled', () => {
  pwaPrompt = null;
  document.getElementById('pwa-banner')?.remove();
  showToast('App installed');
});

if ('serviceWorker' in navigator && window.isSecureContext)
  navigator.serviceWorker.register('/sw.js').catch(e => console.warn('SW register:', e));
else if (/Android/i.test(navigator.userAgent))
  setTimeout(() => showInstallBanner(true), 3000);

/* ─── Boot ───────────────────────────────────────────────────────────── */
async function boot() {
  await fetchStatus();
  document.body.classList.remove('not-ready');
  updateLogoutBtn();
  connectSSE();
  loadConfig();
  /* First run: nothing configured and not skipped before → setup wizard */
  if (!authRequired && !controlRequired && !localStorage.getItem('setup_skipped'))
    showFirstRunSetup();
}
boot();
