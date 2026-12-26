/* In His Presence: baza live a echipei. Un singur Durable Object ține datele și le trimite tuturor prin WebSocket.
   Cheia din link decide rolul. Cine are cheia de citire primește doar proiecția: fără telefoane, vârste, emailuri, notițe. */
import { DurableObject } from 'cloudflare:workers';
import { intake } from './form.js';
const COLS = ['people', 'rooms', 'groups', 'program', 'team', 'tasks', 'log'];
const EDIT = [...COLS], ID = /^[\w.-]{1,120}$/, LOGS = 300;
const enc = new TextEncoder();
async function same(a, b) {
  if (!a || !b) return false;
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
const roleOf = async (k, env) => (await same(k, env.EDIT_KEY)) ? 'edit' : (await same(k, env.VIEW_KEY)) ? 'view' : null;

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (p == '/ws' || p == '/import') return env.TEAM.get(env.TEAM.idFromName('ihp'), { locationHint: 'eeur' }).fetch(req);
    return new Response('In His Presence', { status: p == '/' ? 200 : 404 });
  },
  scheduled(ev, env) { return env.TEAM.get(env.TEAM.idFromName('ihp'), { locationHint: 'eeur' }).pull(); }
};

export class Team extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, data TEXT, PRIMARY KEY(col,id))');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  all(c) { return this.sql.exec('SELECT id,data FROM docs WHERE col=? ORDER BY id', c).toArray().map(r => ({ ...JSON.parse(r.data), id: r.id })); }
  one(c, id) { const r = this.sql.exec('SELECT data FROM docs WHERE col=? AND id=?', c, id).toArray()[0]; return r ? JSON.parse(r.data) : null; }
  put(c, id, d) { this.sql.exec('INSERT OR REPLACE INTO docs VALUES(?,?,?)', c, id, JSON.stringify(d)); }

  pub() {
    return {
      people: this.all('people').map(p => ({ id: p.id, n: p.n, p: p.p, f: p.f || '', s: p.s, pk: p.pk, r: p.r || '', g: p.g || '', lead: !!p.lead })),
      groups: this.all('groups').map(g => ({ id: g.id, n: g.n, o: g.o, loc: g.loc || '' })),
      rooms: this.all('rooms').map(r => ({ id: r.id, hold: r.hold || [], blk: !!r.blk })),
      team: this.all('team').map(t => ({ id: t.id, n: t.n, st: t.st, pid: t.pid || '', what: t.what || '', roles: (t.roles || []).map(r => ({ d: r.d, r: r.r })) })),
      tasks: this.all('tasks').filter(k => k.d != 'lamurit').map(k => ({ id: k.id, d: k.d, t: k.t, who: k.who || '', sub: k.sub || '', due: k.due || '', ok: !!k.ok, o: k.o || 0 }))
    };
  }
  snap(role) {
    if (role == 'view') return { program: this.all('program'), pub: [{ ...this.pub(), id: 'tot' }] };
    return Object.fromEntries([...EDIT, 'form'].map(c => [c, this.all(c)]));
  }

  /* scrie [cale, document sau null] și anunță pe toată lumea, fiecare cu ce are voie să vadă */
  commit(list) {
    const cols = new Set(list.map(([p]) => p.split('/')[0]));
    const vis = [...cols].some(c => !['program', 'log', 'form'].includes(c));
    const before = vis ? JSON.stringify(this.pub()) : '';
    const say = (path, data) => JSON.stringify({ t: 'ch', path, data }), ed = [], vw = [];
    this.ctx.storage.transactionSync(() => {
      for (const [path, doc] of list) {
        const [c, id] = path.split('/');
        if (doc) this.put(c, id, doc); else this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', c, id);
        ed.push(say(path, doc)); if (c == 'program') vw.push(say(path, doc));
      }
      if (cols.has('log')) for (const e of this.all('log').sort((a, b) => b.ts - a.ts).slice(LOGS)) {
        this.sql.exec("DELETE FROM docs WHERE col='log' AND id=?", e.id); ed.push(say('log/' + e.id, null));
      }
    });
    if (vis) { const now = this.pub(); if (JSON.stringify(now) != before) vw.push(say('pub/tot', now)); }
    for (const s of this.ctx.getWebSockets()) {
      const r = s.deserializeAttachment()?.role;
      try { (r == 'edit' ? ed : r == 'view' ? vw : []).forEach(e => s.send(e)); } catch {}
    }
  }

  /* o dată pe minut: înscrierile noi din formular. FORM_CSV e secret, nu stă în repo. */
  async pull() {
    if (!this.env.FORM_CSV) return;
    let csv = '', why = '';
    try {
      const r = await fetch(this.env.FORM_CSV, { signal: AbortSignal.timeout(20000) });
      if (r.ok && /csv/.test(r.headers.get('content-type') || '')) csv = await r.text(); else why = 'raspuns ' + r.status;
    } catch (e) { why = e.name; }
    const people = this.all('people'), st = this.one('form', 'state') || {};   // de aici până la commit nu mai e niciun await
    if (!people.length) return;
    let res; if (csv) try { res = intake(csv, people, st.last); } catch (e) { why = e.message; }
    if (!res) { console.log('formular:', why); return this.commit([['form/state', { ...st, bad: (st.bad || 0) + 1 }]]); }
    if (res.out.length || st.bad || st.last != res.last) this.commit([...res.out, ['form/state', { last: res.last, bad: 0 }]]);
  }

  async fetch(req) {
    if (new URL(req.url).pathname == '/import') {   // o singură dată, cât baza e goală
      if (req.method != 'POST' || await roleOf(req.headers.get('x-key'), this.env) != 'edit') return new Response('nu', { status: 403 });
      const body = await req.json();
      if (this.sql.exec('SELECT 1 FROM docs LIMIT 1').toArray().length) return new Response('Baza are deja date.', { status: 409 });
      let n = 0;
      this.ctx.storage.transactionSync(() => { for (const c of COLS) for (const { id, ...d } of body[c] || []) { this.put(c, id, d); n++; } });
      return Response.json({ n });
    }
    if (req.headers.get('upgrade') != 'websocket') return new Response('websocket', { status: 426 });
    const [a, b] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(b);
    return new Response(null, { status: 101, webSocket: a });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw != 'string' || raw.length > 100000) return ws.close(1009, 'prea mare');
    let m; try { m = JSON.parse(raw); } catch { return ws.close(1003, 'json'); }
    let role = ws.deserializeAttachment()?.role;
    if (!role) {
      role = await roleOf(String(m.k || ''), this.env);
      if (!role) return ws.close(4401, 'cheie');
      ws.serializeAttachment({ role });
      return ws.send(JSON.stringify({ t: 'snap', role, cols: this.snap(role) }));
    }
    if (m.t != 'w') return;
    const no = code => ws.send(JSON.stringify({ t: 'ack', rid: m.rid, code }));
    if (role != 'edit') return no('permission_denied');
    const [c, id, x] = String(m.path).split('/'), d = m.data;
    if (x !== undefined || !COLS.includes(c) || !ID.test(id || '')) return no('invalid_argument');
    if (m.how != 'delete' && (!d || typeof d != 'object' || Array.isArray(d))) return no('invalid_argument');
    let doc = null;
    if (m.how != 'delete') {
      const old = this.one(c, id);
      if (m.how == 'update' && !old) return no('not_found');
      const { id: _, ...rest } = d;
      doc = m.how == 'update' ? { ...old, ...rest } : rest;
    }
    this.commit([[c + '/' + id, doc]]);
    no(undefined);
  }
  webSocketClose(ws) { try { ws.close(); } catch {} }
}
