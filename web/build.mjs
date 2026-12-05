// Makes web/dist: the website. Run: node web/build.mjs   (add --ours to compute our own builds again)
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as E from '../public/engine.js';
import * as A from '../public/advise.js';
import * as core from '../public/simcore.js';
import { CLASSES, validate } from '../server.mjs';
import { curatedFor } from './curated.mjs';
const WEB = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(WEB), DIST = path.join(WEB, 'dist');
const R = async (...p) => JSON.parse(await fs.readFile(path.join(...p), 'utf8')), W = async (f, o) => { const p = path.join(DIST, f); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, typeof o === 'string' ? o : JSON.stringify(o)); };
const [P, ITEMS, NAMES, HEALS, ver, zip] = await Promise.all([...['presets', 'items', 'names', 'heals', 'version'].map(f => R(WEB, 'sim', f + '.json')), fs.readFile(path.join(WEB, 'sim', 'lib.wasm.gz'))]);
core.setData({ P, ITEMS, NAMES });
const DATA = {}; for (const c of CLASSES) { DATA[c] = await R(ROOT, 'data', c + '.json'); const bad = validate(DATA[c]); if (bad) throw new Error(c + ': ' + bad); }
const fromCode = (D, T, c) => { const r = {}; c.split('-').forEach((s, t) => { const L = [...D.talents.trees[t].talents].sort((x, y) => x.row - y.row || x.col - y.col); [...s].forEach((n, i) => { if (+n) r[t + ':' + L[i].name] = +n; }); }); return r; };

// ---- our own builds: start from the simulator authors' build, move points while damage really grows
const OURS = path.join(WEB, 'ours.json');
const OLD = await R(OURS).catch(() => ({ out: {} })), limit = Date.now() + 60 * 60e3;
const stamp = x => ver.tag + ' ' + createHash('sha256').update(JSON.stringify(DATA[x.cls].talents)).digest('hex').slice(0, 12);
const ours = { out: OLD.out };
const todo = process.argv.includes('--ours') ? P.variants : process.argv.includes('--ours-if-needed') ? P.variants.filter(x => ours.out[x.key]?.stamp !== stamp(x)) : [];
if (todo.length) try {
  const sim = await import('../sim.mjs'); await sim.updateSim(false); if (sim.sim.version !== ver.tag) throw new Error('симулаторът на машината е друга версия');
  // what does not fit in one hour is done the next day; until then the older result stays
  for (const x of todo) { if (Date.now() > limit) { console.log('остава за утре'); break; } try { const o = await improve(sim, x); if (o) { ours.out[x.key] = { ...o, stamp: stamp(x) }; await fs.writeFile(OURS, JSON.stringify(ours, null, 1)); console.log(x.key, o.first.toFixed(0), o.dps?.toFixed(0) || '-'); } } catch (e) { console.log('не стана', x.key, e.message); } }
} catch (e) { console.log('без нови сметки: ' + e.message); }
async function improve(sim, x) {
  const D = DATA[x.cls], T = E.flat(D), inf = core.info(x.cls, D), err = r => 1.96 * r.sd / Math.sqrt(r.n); if (!inf.match) return null;
  const talents = inf.list.find(y => y.id === x.id).talents; if (!talents) return null;
  const go = (r, n) => sim.simulate({ variant: x, talents: core.code(D, r), gear: {}, seconds: 180, iterations: n });
  let r = fromCode(D, T, talents); if (E.sum(r) !== 51 || !E.legal(T, r)) return null;
  const first = await go(r, 20000); let cur = first, moved = 0; const tabu = new Set();
  if (!x.tank) for (let k = 0; k < 8; k++) {
    const sp = A.split(T, r), loss = [], gain = [], step = (q, key, d) => { const z = { ...q, [key]: (q[key] || 0) + d }; if (!z[key]) delete z[key]; return z; };
    for (const t of T) if (r[t.key]) loss.push([t, cur.dps - (await go(step(r, t.key, -1), 4000)).dps]);
    for (const t of T) if ((r[t.key] || 0) < t.max && sp[t.tree] >= 5 * (t.row - 1)) gain.push([t, (await go(step(r, t.key, 1), 4000)).dps - cur.dps]);
    const pairs = []; for (const [a, l] of loss) for (const [b, g] of gain) if (a !== b) { const q = step(step(r, a.key, -1), b.key, 1); if (E.legal(T, q) && !tabu.has(core.code(D, q))) pairs.push([g - l, q]); }
    pairs.sort((a, b) => b[0] - a[0]); let hit; for (const [, q] of pairs.slice(0, 8)) { const t = await go(q, 20000); if (t.dps - cur.dps > 1.5 * Math.hypot(err(t), err(cur))) { hit = [q, t]; break; } tabu.add(core.code(D, q)); }
    if (!hit) break; [r, cur] = hit; moved++;
  }
  // main style must stay in the trees the style belongs to
  return { first: first.dps, ...(moved && x.trees.includes(A.mainTree(T, r)) ? { code: core.code(D, r), dps: cur.dps, moved } : {}) };
}

// ---- files
await fs.rm(DIST, { recursive: true, force: true });
for (const f of ['app.js', 'more.js', 'engine.js', 'advise.js', 'heal.js', 'simcore.js', 'worker.js', 'style.css']) await W(f, await fs.readFile(path.join(ROOT, 'public', f), 'utf8'));
for (const f of ['env.js', 'api.js', 'simpool.js', 'simworker.js', 'icons.js', 'favicon.svg', 'sim/wasm_exec.js', 'sim/THIRD-PARTY.txt']) await W(path.basename(f), await fs.readFile(path.join(WEB, f), 'utf8'));
let html = await fs.readFile(path.join(ROOT, 'public', 'index.html'), 'utf8');
const sub = (a, b) => { if (html.split(a).length !== 2) throw new Error('index.html се промени: ' + a); html = html.replace(a, () => b); };
sub('<title>Forever Planner</title>', '<title>WoW Help: билдове и симулатор за WoW Forever</title><meta name="description" content="Таланти, билдове, симулатор на демидж и лекуване за всички 9 класа в World of Warcraft: Forever. На български, безплатно, без регистрация."><meta name="theme-color" content="#121212"><link rel="manifest" href="manifest.webmanifest"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Open+Sans:wght@400;600;700&display=swap"><meta property="og:type" content="website"><meta property="og:locale" content="bg_BG"><meta property="og:site_name" content="WoW Help"><meta property="og:title" content="WoW Help — билдове и симулатор за WoW Forever"><meta property="og:description" content="Таланти, билдове по нива, реален симулатор на демидж и калкулатор за лекуване за всички 9 класа в WoW Forever. На български, без реклами."><meta property="og:url" content="https://wowhelpbg.web.app/"><meta name="twitter:card" content="summary">');
sub('<link rel="icon" href="data:,">', '<link rel="icon" href="favicon.svg">');
sub('<h1>Forever Planner</h1>', '<div class="brandbox"><span class="mbookw"><img class="mbook" src="favicon.svg" alt="" width="48" height="48"></span><div class="mtext"><h1>WoW Help</h1><span class="mtag">WoW Forever калкулатор, билдове и симулатор</span></div></div>');
sub('<button id="upd">', '<button id="upd" hidden>');
sub('<script type="module" src="app.js">', '<noscript>Сайтът има нужда от JavaScript.</noscript><script type="module" src="app.js">');
sub('Имената, иконите и текстовете са на Blizzard Entertainment.', 'Имената, иконите и текстовете от играта са на Blizzard Entertainment. Иконите се зареждат от сървъра за картинки на Wowhead. Лицензи: <a href="THIRD-PARTY.txt">всички</a>.<br>Това е сайт на фен. Не е свързан с Blizzard Entertainment, Wowhead или другите сайтове. World of Warcraft е търговска марка на Blizzard Entertainment.<br>Героите ти се пазят само в твоя браузър. Няма регистрация, реклами или следене.');
await W('index.html', html);
await W('404.html', '<!doctype html><html lang="bg"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Няма такава страница</title><link rel="stylesheet" href="/style.css"><header><h1>Няма такава страница</h1></header><section id="ask"><a href="/">Към началото</a></section></html>');
await W('robots.txt', 'User-agent: *\nAllow: /\n');
await W('manifest.webmanifest', { name: 'WoW Help — WoW Forever', short_name: 'WoW Help', description: 'Таланти, билдове и симулатор за WoW Forever на български.', start_url: '/', display: 'standalone', background_color: '#15161b', theme_color: '#15161b', icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }] });
const SIMFILES = {}, infos = {}, strip = o => JSON.stringify(o);
SIMFILES['presets.json'] = strip(P); SIMFILES['items.json'] = strip(ITEMS.filter(x => x.r <= 60 && !x.s)); SIMFILES['names.json'] = strip(NAMES);
const seen0 = await R(ROOT, 'data', 'status.json').catch(() => ({})), whens = CLASSES.map(c => seen0[c]?.when).filter(Boolean).sort();
const status = { checked: whens.length === CLASSES.length ? whens[0] : new Date().toISOString(), running: false, classes: {}, sim: { version: ver.tag } }, rep = [];
for (const c of CLASSES) {
  const D = DATA[c], T = E.flat(D), i = core.info(c, D); infos[c] = i;
  SIMFILES[`info-${c}.json`] = strip({ ready: true, version: ver.tag, ...i });
  SIMFILES[`heals-${c}.json`] = strip(Object.fromEntries(Object.values(D.spell_desc).map(s => s.id).filter(x => x && HEALS[x]).map(x => [x, HEALS[x]])));
  await W(`data/${c}.json`, { _source: 'talentsforever.com, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ (shortened)', generated: D.generated, talents: D.talents, spell_desc: D.spell_desc, racials: D.racials });
  status.classes[c] = { ok: seen0[c]?.ok !== false, error: seen0[c]?.error || null, generated: D.generated };
  const builds = [], seen = new Set();
  const add = (code, o) => { const ranks = fromCode(D, T, code), k = core.code(D, ranks); if (E.sum(ranks) !== 51 || !E.legal(T, ranks) || seen.has(k) || A.HEAL[c]?.includes(A.mainTree(T, ranks))) return; seen.add(k); builds.push({ ranks, page: 'raid pve', how: 'сметка', ...o }); };
  if (i.match) for (const x of i.list) {
    const o = ours.out[x.key]; if (!o) continue; const tank = P.variants.find(y => y.id === x.id).tank;
    const ref = Math.max(...i.list.filter(y => !!y.tank === !!tank && y.trees[0] === x.trees[0]).map(y => Math.max(ours.out[y.key]?.dps || 0, ours.out[y.key]?.first || 0)));
    if (o.code) add(o.code, { site: 'сметнат тук', label: x.name, tank, dps: o.dps, pref: 2 * o.dps / ref, note: `Сметнат със симулатора: ${Math.round(o.dps)} демидж в секунда, при ${Math.round(o.first)} за билда на авторите. Гледа само демидж в рейд на ниво 60.` });
    add(x.talents, { site: 'wowsims.com', url: 'https://www.wowsims.com/forever/', label: x.name + ' (WoWSims)', tank, dps: o.first, pref: 2 * o.first / ref, note: `Билд на авторите на WoWSims${tank ? '' : `: ${Math.round(o.first)} демидж в секунда`}. Направен е за рейд на ниво 60.` });
  }
  // curated Healing / Leveling / PvP builds (validated 51/51 reaching row 7)
  for (const b of curatedFor(c, D, T)) { const k = core.code(D, b.ranks); if (!seen.has(k)) { seen.add(k); builds.push(b); } }
  // builds published by other sites: only the points, the site's name and a link to the page
  const pub = await R(ROOT, 'data', `builds-${c}.json`).catch(() => ({ builds: [] }));
  for (const b of pub.builds) if (E.legal(T, b.ranks) && /^https:\/\//.test(b.url)) builds.push({ site: b.site, url: b.url, label: `${D.talents.trees[A.mainTree(T, b.ranks)].name} ${A.split(T, b.ranks).join('/')}`, kind: A.kind(b), page: '', how: b.how, ranks: b.ranks, ...(b.order ? { order: b.order } : {}) });
  await W(`data/builds-${c}.json`, { when: pub.when || status.checked, builds, rejected: pub.rejected || 0, errors: [], pages: pub.pages || 0 });
  rep.push(`${c}: sim ${i.match ? i.list.length : 'ИЗКЛЮЧЕН, дървото е друго'}, билдове ${builds.length}`);
}
const id = createHash('sha256').update(zip).update(Object.values(SIMFILES).join('')).digest('hex').slice(0, 10), base = `sim/${ver.tag}-${id}/`;
for (const [f, t] of Object.entries(SIMFILES)) await W(base + f, t);
await fs.writeFile(path.join(DIST, base, 'lib.wasm.gz'), zip);
await W('data/changes.json', await R(ROOT, 'data', 'changes.json').catch(() => [])); await W('data/site.json', { status, sim: base, cdn: '', hash: createHash('sha256').update(zip).digest('hex') });
let total = 0; for (const f of await fs.readdir(DIST, { recursive: true })) { const s = await fs.stat(path.join(DIST, f)); if (s.isFile()) total += s.size; }
console.log(rep.join('\n') + `\n${(total / 1e6).toFixed(1)} MB в ${DIST}`); process.exit();
