/* In His Presence: baza live a echipei. Un singur Durable Object ține datele și le trimite tuturor prin WebSocket.
   Cheia din link decide rolul. Cine are cheia de citire primește doar proiecția: fără telefoane, vârste, emailuri, notițe. */
import { DurableObject } from 'cloudflare:workers';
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
  }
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
    return Object.fromEntries(EDIT.map(c => [c, this.all(c)]));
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
    const before = c == 'program' || c == 'log' ? '' : JSON.stringify(this.pub()), gone = [];
    let doc = null;
    if (m.how == 'delete') this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', c, id);
    else {
      const old = this.one(c, id);
      if (m.how == 'update' && !old) return no('not_found');
      const { id: _, ...rest } = d;
      doc = m.how == 'update' ? { ...old, ...rest } : rest;
      this.put(c, id, doc);
      if (c == 'log') {
        const l = this.all('log').sort((a, b) => b.ts - a.ts).slice(LOGS);
        for (const e of l) { this.sql.exec("DELETE FROM docs WHERE col='log' AND id=?", e.id); gone.push(e.id); }
      }
    }
    const say = (path, data) => JSON.stringify({ t: 'ch', path, data });
    const ed = [say(c + '/' + id, doc), ...gone.map(i => say('log/' + i, null))];
    let vw = null;
    if (c == 'program') vw = ed[0];
    else if (c != 'log') { const now = this.pub(); if (JSON.stringify(now) != before) vw = say('pub/tot', now); }
    for (const s of this.ctx.getWebSockets()) {
      const r = s.deserializeAttachment()?.role;
      try { if (r == 'edit') ed.forEach(e => s.send(e)); else if (r == 'view' && vw) s.send(vw); } catch {}
    }
    no(undefined);
  }
  webSocketClose(ws) { try { ws.close(); } catch {} }
}
