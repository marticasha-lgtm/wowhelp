// The part of the simulator glue that needs no files: used by the PC program and by the website.
let P = null, ITEMS = null, NAMES = null;
export const setData = o => { ({ P, ITEMS, NAMES } = o); };
export const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const EXTRA = { 'warrior:Arms с двуръчно оръжие': '30303213132215201-55050000002-2', 'warrior:Fury с две оръжия': '30303213002-050530045122100231', 'warrior:Fury с двуръчно оръжие': '30303213032-050500350122110231', 'warrior:Танк': '05-05050005-150531120300001351', 'rogue:Mutilate с ками': '00530311231251031-32030302020103-001', 'rogue:Combat с бавно оръжие': '00530320201-3200132202012321551', 'rogue:Combat с ками': '005303002-3203030202012321351-005', 'rogue:Hemorrhage': '00530301-320003-005233031321001151', 'mage:Arcane': '050205223101311531-5500003-003', 'mage:Fire': '0502052001001-55500001230133031-003', 'mage:Frostfire Bolt': '-5550000123011303-2035010311013002', 'mage:Frost': '2032250100003--053500001121331251', 'druid:Мечка, танк': '050022-5023030212310112501-055' };
export const raceOf = n => /High Order/i.test(n) ? 'RaceHighOrderSkyborne' : /Windshaper/i.test(n) ? 'RaceWindshaperSkyborne' : ({ Dwarf: 'RaceDwarf', Gnome: 'RaceGnome', Human: 'RaceHuman', 'Night Elf': 'RaceNightElf', Orc: 'RaceOrc', Tauren: 'RaceTauren', Troll: 'RaceTroll', Undead: 'RaceUndead' })[n] || null;

const STATS = { str: 0, agi: 1, sta: 2, int: 3, sp: 5, spi: 13, ap: 14, rap: 15, hit: 17, crit: 18, haste: 19, arp: 20, exp: 21, def: 22, arm: 27 };
export const statKeys = Object.keys(STATS);
export function request({ variant: x, talents, race, gear = {}, solo, seconds = 180, iterations = 1000, bonus, seed = 101 }) {
  const b = structuredClone(x.base), p = b.player;
  p.name = 'Player'; if (talents != null) p.talentsString = talents; if (race) p.race = race;
  const it = p.equipment.items; while (it.length < 17) it.push({});
  for (const [s, id] of Object.entries(gear)) it[s] = id ? { id, ...(it[s]?.enchant ? { enchant: it[s].enchant } : {}) } : {};
  const mh = ITEMS?.find(y => y.i === it[14]?.id); if (mh?.h === 4 && it[15]?.id) it[15] = {};
  if (solo) { const c = p.consumables || {}; p.consumables = { mhWeaponImbueId: c.mhWeaponImbueId || 0, ohWeaponImbueId: c.ohWeaponImbueId || 0 }; p.buffs = {}; b.raidBuffs = {}; b.partyBuffs = {}; b.debuffs = {}; }
  if (bonus) { const a = Array(40).fill(0); for (const [k, n] of Object.entries(bonus)) if (k in STATS) a[STATS[k]] = n; p.bonusStats = { stats: a, pseudoStats: [] }; }
  const enc = structuredClone(x.encounter); enc.duration = seconds; enc.durationVariation = Math.min(5, seconds / 10);
  const tanks = x.tank ? (b.tanks || [{ type: 'Player', index: 0 }]) : [];
  if (x.tank) for (const t of enc.targets) t.tankIndex = 0; else for (const t of enc.targets) t.tankIndex = -1;
  return { type: 'SimTypeIndividual', raid: { numActiveParties: 1, parties: [{ players: [p, {}, {}, {}, {}], buffs: b.partyBuffs }, {}, {}, {}, {}], buffs: b.raidBuffs, debuffs: b.debuffs, tanks }, encounter: enc, simOptions: { iterations, randomSeed: String(seed) } };
}
function label(id) {
  if (id.spellId) return NAMES?.spell[id.spellId] || 'Умение ' + id.spellId; if (id.itemId) return NAMES?.item[id.itemId] || 'Предмет ' + id.itemId;
  return ({ OtherActionAttack: 'Обикновен удар', OtherActionShoot: 'Обикновен изстрел' })[id.otherId] || String(id.otherId || 'Друго').replace('OtherAction', '');
}
// Turns the simulator's raw answer into what the page shows.
export function result(r, o) {
  if (r.error?.message) throw new Error(r.error.message.split('\n')[0].slice(0, 200));
  const p = r.raidMetrics.parties[0].players[0], n = r.iterationsDone || o.iterations, secs = r.avgIterationDuration || o.seconds, by = {};
  const add = (a, pet) => { for (const q of a.actions) { const t = q.targets.reduce((z, y) => ({ d: z.d + y.damage, c: z.c + y.casts, h: z.h + y.hits + y.crits + y.ticks + y.critTicks + y.glances + y.resistedHits + y.resistedCrits, k: z.k + y.crits + y.critTicks + y.resistedCrits }), { d: 0, c: 0, h: 0, k: 0 }); if (t.d <= 0) continue; const nm = label(q.id) + (pet ? ` (${pet})` : ''), e = by[nm] ||= { name: nm, dps: 0, casts: 0, hits: 0, crits: 0 }; e.dps += t.d / n / secs; e.casts += t.c / n; e.hits += t.h / n; e.crits += t.k / n; } };
  add(p); for (const q of p.pets || []) add(q, q.name);
  return { dps: p.dps.avg, sd: p.dps.stdev, n, tps: p.threat.avg, dtps: p.dtps?.avg || 0, death: p.chanceOfDeath || 0, oom: p.secondsOomAvg || 0, secs, actions: Object.values(by).sort((a, b) => b.dps - a.dps) };
}
// Sim trees must equal the planner's trees, or the points would land on the wrong talents.
export function sameTrees(cls, data) {
  const a = P?.trees[cls]; if (!a || !data) return false;
  const b = data.talents.trees.flatMap(t => [...t.talents].sort((x, y) => x.row - y.row || x.col - y.col).map(x => [norm(x.name), x.max]));
  return a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);
}
export const code = (data, ranks) => data.talents.trees.map((t, ti) => [...t.talents].sort((x, y) => x.row - y.row || x.col - y.col).map(x => ranks[ti + ':' + x.name] || 0).join('')).join('-');
export function info(cls, data) {
  const list = P.variants.filter(x => x.cls === cls).map(x => ({ id: x.id, key: x.key, name: x.name, trees: x.trees, tank: x.tank, talents: x.base.player.talentsString || EXTRA[x.key] || '', gear: x.base.player.equipment.items.map(y => y?.id || 0), race: x.base.player.race }));
  return { match: sameTrees(cls, data), list, names: Object.fromEntries(list.flatMap(x => x.gear).filter(Boolean).map(i => [i, NAMES.item[i] || String(i)])) };
}
// Checks everything the page sent before it reaches the simulator.
export function prepare(cls, data, q) {
  if (!P) throw new Error('симулаторът още не е готов'); if (!sameTrees(cls, data)) throw new Error('талантите на симулатора са различни от сегашните');
  const x = P.variants.find(y => y.cls === cls && y.id === q.variant); if (!x) throw new Error('няма такъв стил');
  const race = q.race ? raceOf(q.race) : null, gear = {}, ranks = {}, bonus = {};
  for (const [s, id] of Object.entries(q.gear || {})) if (/^(\d|1[0-6])$/.test(s) && Number.isInteger(id) && id >= 0) gear[s] = id;
  for (const t of data.talents.trees.keys()) for (const y of data.talents.trees[t].talents) { const n = q.ranks?.[t + ':' + y.name]; if (Number.isInteger(n) && n > 0 && n <= y.max) ranks[t + ':' + y.name] = n; }
  for (const [k, n] of Object.entries(q.bonus || {})) if (k in STATS && Math.abs(n) <= 500) bonus[k] = Number(n);
  return { variant: x, talents: code(data, ranks), race, gear, solo: !!q.solo, seconds: [30, 60, 180, 300].includes(q.seconds) ? q.seconds : 180, iterations: Math.max(100, Math.min(20000, q.iterations | 0)), bonus };
}
const ARMOR = { warrior: 4, paladin: 4, hunter: 3, shaman: 3, rogue: 2, druid: 2, priest: 1, mage: 1, warlock: 1 }, NUM = { warrior: 1, paladin: 2, hunter: 3, rogue: 4, priest: 5, shaman: 7, mage: 8, warlock: 9, druid: 11 };
const WEAP = { warrior: [1, 2, 3, 4, 6, 7, 8, 9, 5], paladin: [1, 4, 6, 7, 9, 5], hunter: [1, 2, 3, 6, 8, 9, 5], rogue: [2, 3, 4, 9, 5], priest: [2, 4, 8, 5], shaman: [1, 2, 3, 4, 7, 8, 5], mage: [2, 8, 9, 5], warlock: [2, 8, 9, 5], druid: [2, 3, 4, 8, 5, 6] };
const RANGED = { warrior: [1, 2, 3, 4], hunter: [1, 2, 3, 4], rogue: [1, 2, 3, 4], priest: [5], mage: [5], warlock: [5], paladin: [7], druid: [6], shaman: [8] };
const TYPE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12, 12, 13, 13, 14];
export function search(cls, slot, text) {
  if (!ITEMS || !(slot >= 0 && slot <= 16)) return []; const t = text.toLowerCase();
  return ITEMS.filter(x => x.t === TYPE[slot] && (!x.c.length || x.c.includes(NUM[cls])) && x.r <= 60 && !x.s && x.n.toLowerCase().includes(t)
    && ([0, 2, 4, 5, 6, 7, 8, 9].includes(slot) ? slot === 3 || !x.a || x.a <= ARMOR[cls] : true)
    && (slot === 16 ? RANGED[cls].includes(x.g) : slot >= 14 ? WEAP[cls].includes(x.w) && (slot === 14 ? x.h !== 3 && ![5, 7].includes(x.w) : x.h === 2 || x.h === 3) : true)).sort((a, b) => b.l - a.l).slice(0, 40).map(x => ({ id: x.i, name: x.n, lvl: x.l, q: x.q, icon: x.ic }));
}
