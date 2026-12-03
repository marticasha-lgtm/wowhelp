// Local only: serves the planner and keeps the talent data fresh.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from './sources.mjs';
import { flat } from './public/engine.js';
import * as sim from './sim.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public'), DATA = path.join(ROOT, 'data');
const PORT = Number(process.env.PORT || 4817);
const SRC = process.env.PLANNER_SRC || 'https://talentsforever.com/export/';
export const CLASSES = ['warrior', 'paladin', 'hunter', 'rogue', 'priest', 'shaman', 'mage', 'warlock', 'druid'];
const EVERY = 6 * 3600e3;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const status = { checked: null, running: false, classes: {}, sim: sim.sim };

const readJson = async (f, d) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return d; } };
async function writeSafe(f, text) { await fs.writeFile(f + '.tmp', text); await fs.rename(f + '.tmp', f); }

// Refuse anything that does not look like complete talent data.
export function validate(j) {
  const trees = j?.talents?.trees;
  if (!Array.isArray(trees) || trees.length !== 3) return 'няма 3 дървета';
  for (const t of trees) {
    if (!Array.isArray(t.talents) || t.talents.length < 10) return 'непълно дърво';
    const names = new Set(t.talents.map(x => x.name));
    for (const x of t.talents) {
      if (typeof x.name !== 'string' || !(x.max >= 1 && x.max <= 5) || !(x.row >= 1 && x.row <= 7) || !(x.col >= 1 && x.col <= 4)) return 'грешен талант';
      if (!Array.isArray(x.desc) || x.desc.length !== x.max || x.desc.some(d => typeof d !== 'string')) return 'грешен текст: ' + x.name;
      if (x.req && !names.has(x.req)) return 'липсва изискване: ' + x.req;
    }
  }
  if (!j.spell_desc || typeof j.spell_desc !== 'object') return 'няма умения';
  return null;
}

export function diff(a, b) {
  const out = [], flat = j => new Map(j.talents.trees.flatMap(t => t.talents.map(x => [t.name + ' / ' + x.name, x])));
  const A = flat(a), B = flat(b);
  for (const [k, x] of B) {
    const o = A.get(k);
    if (!o) out.push('Нов талант: ' + k);
    else if (o.max !== x.max || o.row !== x.row || o.req !== x.req || JSON.stringify(o.desc) !== JSON.stringify(x.desc))
      out.push(`Променен талант: ${k}. Беше: ${o.desc.at(-1)} Сега: ${x.desc.at(-1)}`);
  }
  for (const k of A.keys()) if (!B.has(k)) out.push('Махнат талант: ' + k);
  for (const k in b.spell_desc) {
    const o = a.spell_desc[k], n = b.spell_desc[k];
    if (!o) out.push('Ново умение: ' + k.split('|').slice(1).join(' '));
    else if (o.d !== n.d || JSON.stringify(o.l) !== JSON.stringify(n.l)) out.push('Променено умение: ' + k.split('|').slice(1).join(' ') + '. Сега: ' + n.d);
  }
  return out;
}

export async function update() {
  if (status.running) return status;
  status.running = true;
  await fs.mkdir(DATA, { recursive: true });
  try {
    for (const c of CLASSES) {
      const f = path.join(DATA, c + '.json'), old = await readJson(f, null);
      const s = status.classes[c] = { ok: false, error: null, generated: old?.generated ?? null };
      try {
        const r = await fetch(SRC + c + '.json', { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'local-talent-planner' } });
        if (!r.ok) throw new Error('сайтът върна ' + r.status);
        const text = await r.text(), j = JSON.parse(text), bad = validate(j);
        if (bad) throw new Error(bad);
        if (old) {
          const ch = diff(old, j);
          if (ch.length) {
            const lf = path.join(DATA, 'changes.json'), log = await readJson(lf, []);
            log.unshift({ when: new Date().toISOString(), cls: c, changes: ch.slice(0, 200) });
            await writeSafe(lf, JSON.stringify(log.slice(0, 100)));
          }
        }
        await writeSafe(f, text);
        s.ok = true; s.generated = j.generated ?? null;
      } catch (e) { s.error = String(e.message || e); }   // keep the previous good copy
    }
    status.checked = new Date().toISOString();
  } finally { status.running = false; }
  return status;
}

// Published builds: one slow pass a day per class, or on request. A failed pass keeps the old list.
const busy = new Map();
async function getPage(u) {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'local-talent-planner' } });
  if (!r.ok) throw new Error('сайтът върна ' + r.status);
  return (await r.text()).slice(0, 3e6);
}
export async function builds(c, force) {
  const f = path.join(DATA, 'builds-' + c + '.json'), old = await readJson(f, null), cur = await readJson(path.join(DATA, c + '.json'), null);
  if (!cur) return { builds: [], errors: ['няма данни за класа'], when: null };
  const tree = JSON.stringify(cur.talents.trees.map(t => t.talents.map(x => [x.name, x.row, x.col, x.max, x.req])));
  if (old && !force && old.tree === tree && Date.now() - Date.parse(old.when) < 24 * 3600e3) return old;
  if (!busy.has(c)) busy.set(c, (async () => {
    const n = { ...(await collect(c, flat(cur), getPage)), tree };
    if (!n.builds.length && old?.tree === tree) return { ...old, errors: n.errors, stale: true };
    // a site that did not answer keeps its older builds
    const down = new Set(n.errors.map(e => { try { return new URL(e.match(/^https:\/\/[^\s]+?(?=: )/)[0]).hostname; } catch { return ''; } }));
    if (old?.tree === tree) for (const b of old.builds) if (down.has(b.site) && !n.builds.some(y => y.site === b.site && JSON.stringify(Object.entries(y.ranks).sort()) === JSON.stringify(Object.entries(b.ranks).sort()))) n.builds.push(b);
    await writeSafe(f, JSON.stringify(n)); return n;
  })().finally(() => busy.delete(c)));
  return busy.get(c);
}

const server = http.createServer(async (q, r) => {
  const send = (code, type, body) => { r.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(body); };
  try {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || '')) return send(403, 'text/plain', 'no');
    const u = new URL(q.url, 'http://localhost');
    if (u.pathname === '/api/status') return send(200, 'application/json', JSON.stringify(status));
    if (u.pathname === '/api/update' && q.method === 'POST') {
      if (q.headers['x-planner'] !== '1') return send(403, 'text/plain', 'no');
      await sim.updateSim(true); return send(200, 'application/json', JSON.stringify(await update()));
    }
    if (u.pathname === '/api/changes') return send(200, 'application/json', JSON.stringify(await readJson(path.join(DATA, 'changes.json'), [])));
    const m = u.pathname.match(/^\/api\/data\/([a-z]+)$/);
    if (m) {
      if (!CLASSES.includes(m[1])) return send(404, 'text/plain', 'no');
      try { return send(200, 'application/json', await fs.readFile(path.join(DATA, m[1] + '.json'), 'utf8')); }
      catch { return send(404, 'application/json', '{"error":"no data"}'); }
    }
    const sm = u.pathname.match(/^\/api\/(sim|simrun|items|heals)\/([a-z]+)$/);
    if (sm && CLASSES.includes(sm[2])) {
      const cls = sm[2], data = await readJson(path.join(DATA, cls + '.json'), null);
      if (sm[1] === 'sim') return send(200, 'application/json', JSON.stringify(sim.info(cls, data)));
      if (sm[1] === 'items') return send(200, 'application/json', JSON.stringify(sim.search(cls, Number(u.searchParams.get('slot')), (u.searchParams.get('q') || '').slice(0, 60))));
      if (sm[1] === 'heals') return send(200, 'application/json', JSON.stringify(sim.heals(Object.values(data?.spell_desc || {}).map(s => s.id).filter(Boolean))));
      if (q.method !== 'POST' || q.headers['x-planner'] !== '1') return send(403, 'text/plain', 'no');
      let body = ''; for await (const c of q) { body += c; if (body.length > 1e5) return send(413, 'text/plain', 'no'); }
      try { return send(200, 'application/json', JSON.stringify(await sim.fromWeb(cls, data, JSON.parse(body)))); }
      catch (e) { return send(200, 'application/json', JSON.stringify({ error: String(e.message || e) })); }
    }
    const b = u.pathname.match(/^\/api\/builds\/([a-z]+)$/);
    if (b && CLASSES.includes(b[1])) return send(200, 'application/json', JSON.stringify(await builds(b[1], q.method === 'POST' && q.headers['x-planner'] === '1')));
    const f = path.normalize(path.join(PUB, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)));
    if (!f.startsWith(PUB + path.sep)) return send(403, 'text/plain', 'no');
    send(200, TYPES[path.extname(f)] || 'application/octet-stream', await fs.readFile(f));
  } catch (e) { send(e.code === 'ENOENT' ? 404 : 500, 'text/plain', 'error'); }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const url = 'http://localhost:' + PORT;
  const open = async () => { if (process.argv.includes('--open')) (await import('node:child_process')).exec('start "" ' + url); };
  server.on('error', async e => { if (e.code === 'EADDRINUSE') { console.log('Вече е пуснато: ' + url); await open(); } else { console.error(e); } process.exitCode = 1; });
  server.listen(PORT, '127.0.0.1', async () => { console.log('Forever Planner: ' + url + '\nОстави този прозорец отворен.'); const all = () => { update(); sim.updateSim(); }; all(); setInterval(all, EVERY); await open(); });
}
