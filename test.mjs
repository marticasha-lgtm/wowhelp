import assert from 'node:assert';
import fs from 'node:fs';
import { update, validate, diff, CLASSES } from './server.mjs';
import * as E from './public/engine.js';
const st = await update();
for (const c of CLASSES) assert(st.classes[c].ok, c + ' ' + st.classes[c].error);
const load = c => JSON.parse(fs.readFileSync(new URL('./data/' + c + '.json', import.meta.url)));
for (const c of CLASSES) { // any legal filling works for all classes, and has a legal order
  const d = load(c), T = E.flat(d), r = E.fill(T, {}, 51, []);
  assert.equal(E.sum(r), 51); assert(E.legal(T, r), c);
  const o = E.orderFor(d, E.DEF, 'burst4', r, false); assert.equal(o.length, 51, c);
  const q = {}; for (const s of o) { const x = T.find(y => y.key === s.key); assert(E.canAdd(T, q, x), c + s.name); q[s.key] = (q[s.key] || 0) + 1; }
}
// a broken download is refused, a changed talent is reported
const d = load('rogue'), copy = structuredClone(d);
assert.equal(validate(d), null); assert(validate({})); copy.talents.trees[0].talents[0].desc[2] = 'x'; assert.equal(diff(d, copy).length, 1);
copy.talents.trees[0].talents.pop(); copy.talents.trees[0].talents.length = 3; assert(validate(copy));
// hand-checked numbers: (250% * (105 + 1200/14*1.7) + 290) * 1.2
const T = E.flat(d), names = ['Malice', 'Ruthlessness', 'Vigor', 'Lethality', 'Cold Blood', 'Relentless Strikes', 'Coup de Grace', 'Opportunity', 'Improved Ambush', 'Initiative', 'Premeditation', 'Serrated Blades', 'Preparation'];
const r = E.fill(T, E.expand(T, names)), B = E.build(d, T, r, E.DEF, 60);
assert(E.legal(T, r)); assert.equal(E.sum(r), 51); assert.equal(B.warn.size, 0);
assert.equal(Math.round(B.H.amb.raw), Math.round((2.5 * (105 + 1200 / 14 * 1.7) + 290) * 1.2));
assert.equal(Math.round(B.H.ev.raw), Math.round((958 + 180) * 1.2)); assert(Math.abs(B.k - (1 - 2002 / 7502)) < 1e-9);
console.log('27/3/21-type', E.simulate(B, E.GOALS.burst12, 400).dmg | 0);
const full = E.readTalents(T, Object.fromEntries(T.map(x => [x.key, x.max])), B.warn); assert.equal(B.warn.size, 0, [...B.warn]); assert.deepEqual(full['Flash of Steel'], [15, 2]); assert.deepEqual(full['Puncturing Wounds'], [30, 15, 45]); assert.deepEqual(full['Boot Knife'], [100, 2]); assert.deepEqual(full['Hack and Slash'], [5]); assert.deepEqual(full['Vigor'], [10]);
for (let l = 10; l <= 60; l++) { const w = new Set(); E.readRogue(d, l, w); assert.equal(w.size, 0, l + [...w]); }
for (const g in E.GOALS) {
  const t0 = Date.now(), o = E.optimise(d, E.DEF, g, {}), T1 = Date.now() - t0, ord = E.orderFor(d, E.DEF, g, o.ranks, true);
  { const ref = E.simulate(B, E.GOALS[g], 250).dmg; console.log('ref', g, ref | 0); assert(o.dmg >= ref - 1, g); }
  assert(E.legal(T, o.ranks)); assert.equal(ord.length, 51);
  const q = {}; for (const s of ord) { const x = T.find(y => y.key === s.key); assert(E.canAdd(T, q, x), s.name); q[s.key] = (q[s.key] || 0) + 1; }
  console.log(g, [0, 1, 2].map(i => T.reduce((a, x) => a + (x.tree === i ? o.ranks[x.key] || 0 : 0), 0)).join('/'), Math.round(o.dmg), 'opt', T1, 'ms, all', Date.now() - t0, '\n  ', E.simulate(E.build(d, T, o.ranks, E.DEF, 60), E.GOALS[g], 250).log.map(e => e.n + (e.d ? ' ' + Math.round(e.d) : '')).join(' > '), '\n  ', ord.map(s => s.name).filter((n, i, a) => n !== a[i - 1]).join(', '));
}
const base = { '1:Riposte': 0, '1:Lightning Reflexes': 3 }; delete base['1:Riposte'];
const o2 = E.optimise(d, E.DEF, 'burst4', { base, runs: 1 }); assert(o2.ranks['1:Lightning Reflexes'] >= 3); assert(E.legal(T, o2.ranks));
assert.deepEqual(E.unknownRogue(d, E.KNOWN_ROGUE), []);
console.log('ALL OK');
