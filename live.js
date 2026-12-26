/* Legătura live. Ține locul bazei din artifactul Claude: aceleași apeluri, dar prin WebSocket spre serverul nostru.
   Linkul arată așa: …/#edit-CHEIE/camere sau …/#vezi-CHEIE/camere. Cheia rămâne în dreptul lui #, deci nu ajunge la GitHub. */
{
const URL_ = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'ws://127.0.0.1:8799/ws' : 'wss://in-his-presence.elodkoreh8.workers.dev/ws';
const part = () => { const m = /^#((?:edit|vezi)-[\w-]+)(?:\/(\w*))?/.exec(location.hash); return m ? { k: m[1], t: m[2] || '' } : { k: '', t: '' }; };
const KEY = part().k;
window.TAB = { get: () => part().t, set: t => history.replaceState(null, '', '#' + KEY + '/' + t) };
addEventListener('hashchange', () => { const k = part().k; if (k && k != KEY) location.reload(); });

const store = {}, subs = [], wait = new Map();
let ws, role = null, rid = 0, tries = 0, seen = 0, dead = false, offT, start;
const ready = new Promise(r => start = r);
const snapOf = c => [...(store[c] || new Map())].map(([id, d]) => ({ id, data: () => d }));
function tell(c, ch) {
  for (const s of subs) if (s.c == c) s.f({ metadata: { fromCache: false }, docs: s.view(snapOf(c)), docChanges: () => ch });
}
const chg = (type, id, d) => ({ type, doc: { id, data: () => d } });
function put(c, id, d) {
  const m = store[c] ??= new Map(), had = m.has(id);
  if (d === null) { if (!had) return null; m.delete(id); return chg('removed', id); }
  if (had && JSON.stringify(m.get(id)) == JSON.stringify(d)) return null;
  m.set(id, d); return chg(had ? 'modified' : 'added', id, d);
}
const bar = document.createElement('div');
bar.id = 'off'; bar.setAttribute('role', 'status'); bar.hidden = true;
bar.textContent = 'Fără legătură. Ce vezi poate fi vechi, se actualizează singur când revine.';
document.body.append(bar);

function open() {
  if (dead) return;
  ws = new WebSocket(URL_); const me = ws;
  me.onopen = () => { seen = Date.now(); me.send(JSON.stringify({ k: KEY })); };
  me.onmessage = e => {
    if (me != ws) return;
    seen = Date.now(); if (e.data == 'pong') return;
    const m = JSON.parse(e.data);
    if (m.t == 'snap') {
      tries = 0; role = m.role; clearTimeout(offT); offT = 0; bar.hidden = true;
      for (const c in m.cols) {
        const ids = new Set(m.cols[c].map(d => d.id)), ch = [];
        for (const id of [...(store[c] ??= new Map()).keys()]) if (!ids.has(id)) ch.push(put(c, id, null));
        for (const { id, ...d } of m.cols[c]) ch.push(put(c, id, d));
        tell(c, ch.filter(Boolean));
      }
      start(true);
    } else if (m.t == 'ch') { const [c, id] = m.path.split('/'), x = put(c, id, m.data); if (x) tell(c, [x]); }
    else if (m.t == 'ack') { const w = wait.get(m.rid); wait.delete(m.rid); if (w) { clearTimeout(w.t); m.code ? w.no({ code: m.code }) : w.ok(); } }
  };
  me.onclose = e => {
    if (me != ws) return;
    for (const w of wait.values()) { clearTimeout(w.t); w.no({ code: 'unavailable' }); } wait.clear();
    if (e.code == 4401) { dead = true; if (role) location.reload(); return start(false); }
    if (role && !offT) offT = setTimeout(() => bar.hidden = false, 2500);
    setTimeout(() => { if (me == ws) open(); }, Math.min(15000, 400 * 2 ** tries++) * (.7 + Math.random() * .6));
  };
}
function check() {
  if (!ws || dead) return;
  if (ws.readyState == 1) {
    const t = Date.now(), me = ws; me.send('ping');
    setTimeout(() => { if (me == ws && me.readyState == 1 && seen < t) { me.onclose({ code: 1006 }); me.close(); } }, 6000);
  } else if (ws.readyState == 3) { tries = 0; open(); }
}
setInterval(() => { if (!document.hidden) check(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
addEventListener('online', check);

const write = (path, how, data) => new Promise((ok, no) => {
  if (ws?.readyState != 1 || !role) return no({ code: 'unavailable' });
  const id = ++rid; wait.set(id, { ok, no, t: setTimeout(() => { wait.delete(id); no({ code: 'timeout' }); }, 12000) });
  ws.send(JSON.stringify({ t: 'w', rid: id, path, how, data }));
});
const query = (c, view = l => l) => ({
  limit: n => query(c, l => view(l).slice(0, n)),
  orderBy: (k, dir) => query(c, l => view(l).sort((a, b) => (dir == 'desc' ? -1 : 1) * (a.data()[k] - b.data()[k]))),
  onSnapshot(f) { subs.push({ c, f, view }); queueMicrotask(() => { const l = snapOf(c); f({ metadata: { fromCache: false }, docs: view(l), docChanges: () => l.map(d => chg('added', d.id, d.data())) }); }); }
});
const db = {
  doc: p => ({ set: d => write(p, 'set', d), update: d => write(p, 'update', d), delete: () => write(p, 'delete') }),
  collection: c => query(c)
};
window.LIVE = { ready, db, get ro() { return role == 'view'; } };
KEY ? open() : start(false);
}
