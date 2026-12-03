// Needs the planner running. Checks the simulator, items, races and healing for every class.
import assert from 'node:assert';
import * as E from './public/engine.js';
import * as H from './public/heal.js';
import { toCode, fromCode } from './public/more.js';
const B = 'http://localhost:4817', J = async u => (await fetch(B + u)).json();
const run = async (c, b) => (await fetch(B + '/api/simrun/' + c, { method: 'POST', headers: { 'x-planner': '1' }, body: JSON.stringify(b) })).json();
for (const c of ['warrior', 'paladin', 'hunter', 'rogue', 'priest', 'shaman', 'mage', 'warlock', 'druid']) {
  const D = await J('/api/data/' + c), T = E.flat(D), i = await J('/api/sim/' + c); assert(i.ready && i.match, c);
  const R = E.fill(T, {}, 51, []); assert.deepEqual(E.sum(fromCode(D, T, toCode(D, R))), 51, c); assert.equal(fromCode(D, T, '9999'), null);
  assert(i.list.length, c);
  for (const v of i.list) {
    const ranks = v.talents ? fromCode(D, T, v.talents) : R; assert(ranks, c + v.key + ' ' + v.talents);
    for (const solo of [false, true]) { const r = await run(c, { variant: v.id, race: 'x', gear: {}, solo, seconds: 60, ranks, iterations: 300 }); assert(r.dps > 5, c + v.key + JSON.stringify(r).slice(0, 200)); if (!solo) { console.log(c, v.name, Math.round(r.dps)); const bad = r.actions.filter(a => /\d{4,}/.test(a.name)); if (bad.length) console.log('  no name', bad.map(a => a.name)); } }
    const noName = v.gear.filter(id => id && !i.names[id]); assert.equal(noName.length, 0, c + noName);
  }
  for (const f of ['Horde', 'Alliance']) for (const x of D.racials[f].filter(x => x.classes.some(y => y.toLowerCase() === c))) { const r = await run(c, { variant: i.list[0].id, race: x.race, gear: {}, solo: false, seconds: 60, ranks: R, iterations: 100 }); assert(r.dps > 0, c + x.race + r.error); }
  for (let s = 0; s < 17; s++) { const l = await J(`/api/items/${c}?slot=${s}&q=`); if (!l.length) console.log('  no items', c, s); }
  if (H.canHeal(c)) { const k = await J('/api/heals/' + c); for (const lvl of [10, 20, 40, 60]) for (const x of H.calc(D, c, T, R, { hp: 300, crit: 10 }, lvl, k).rows) assert(x.total > 0 && x.hps > 0 && isFinite(x.hpm), c + x.name); }
}
assert((await run('rogue', { variant: 'nope' })).error);
assert.equal((await fetch(B + '/api/simrun/rogue', { method: 'POST', body: '{}' })).status, 403);
console.log('ALL OK 3');
