// WoWSims Forever (MIT, github.com/wowsims/forever): downloads the official release, checks its SHA-256, and runs it locally.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as core from './public/simcore.js';
const { norm } = core;
export const { request, search, raceOf, sameTrees, code, statKeys } = core;

const ROOT = path.dirname(fileURLToPath(import.meta.url)), DIR = path.join(ROOT, 'engine');
const STATE = path.join(DIR, 'state.json'), UA = { 'User-Agent': 'local-talent-planner' };
export const sim = { version: null, running: false, checked: null, error: null, variants: 0, dropped: [] };
let P = null, ITEMS = null, NAMES = null, HEALS = null;
const run = (exe, args, ms = 120000) => new Promise((ok, no) => execFile(exe, args, { timeout: ms, maxBuffer: 64e6, windowsHide: true }, (e, out, err) => e ? no(new Error(String(err || e.message).trim().split('\n').at(-1).slice(0, 300))) : ok(out)));
const get = async (u, left = 2) => { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error('GitHub върна ' + r.status); return r; } catch (e) { if (!left) throw e; await new Promise(s => setTimeout(s, 4000)); return get(u, left - 1); } };
const readJ = async f => JSON.parse(await fs.readFile(f, 'utf8'));
const write = async (f, x) => { await fs.writeFile(f + '.tmp', x); await fs.rename(f + '.tmp', f); };

// ---- what to simulate for each class and talent tree -----------------------
const T = 'TristateEffectRegular';
const PHYS = { raidBuffs: { markOfTheWild: true, powerWordFortitude: true, strengthOfEarthTotem: 1, windfuryTotem: true, graceOfAirTotem: 1, leaderOfThePack: true }, buffs: { greaterBlessingOfKings: true, greaterBlessingOfMight: 1 }, debuffs: { curseOfRecklessness: true, giftOfArthas: true, sunderArmor: true, faerieFire: true } };
const CAST = { raidBuffs: { arcaneIntellect: true, prayerOfSpirit: true, markOfTheWild: true, powerWordFortitude: true, moonkinAura: true }, partyBuffs: { manaSpringTotem: T }, buffs: { greaterBlessingOfKings: true, greaterBlessingOfWisdom: 1 }, debuffs: { judgementOfWisdom: true, curseOfElements: true } };
const WAR = { queueDelay: 250, useBattleShout: true, stanceSnapshot: true };
const HEALING = { hps: 760, cadenceSeconds: .3, cadenceVariation: .64, absorbFrac: .015, burstWindow: 6, inspirationUptime: .25 };
const C = (o, l = {}) => ({ ...l, names: o });
const warC = C({ foodId: 'SmokedDesertDumplings', explosiveId: 'SAFTCleverDynamite', mhImbueId: 'DenseSharpeningStone', resourcePotId: 'MightyRagePotion', extraIds: ['GoblinSapperCharge', 'JujuPower', 'JujuMight', 'ROIDS'], elixirIds: ['ElixirOfTheMongoose'] });
const rogC = C({ foodId: 'SwiftstrikeSteak', offensivePotId: 'MajorFrenzyPotion', conjuredId: 'ThistleTea', mhImbueId: 'DenseWeightstone', ohImbueId: 'DenseSharpeningStone', mhWeaponImbueId: 'InstantPoisonVI', ohWeaponImbueId: 'DeadlyPoisonIV', elixirIds: ['ElixirOfTheMongoose', 'ElixirOfGreaterFortitude'], extraIds: ['JujuMight', 'GroundScorpokAssay', 'DragonbreathChili'] });
const magC = C({ flaskId: 'FlaskOfSupremePower', foodId: 'LobsterStew', mhImbueId: 'WizardOil', resourcePotId: 'MajorManaPotion', elixirIds: ['GreaterArcaneElixir', 'GreaterMagebloodElixir'] });
const catC = C({ flaskId: 'FlaskOfNaturalAggression', foodId: 'SwiftstrikeSteak', conjuredId: 'DemonicRune', mhImbueId: 'DenseWeightstone', resourcePotId: 'MajorManaPotion', elixirIds: ['ElixirOfTheMongoose'], extraIds: ['JujuMight', 'JujuPower', 'GroundScorpokAssay'] });
const v = (cls, trees, name, o) => ({ cls, trees, name, ...o });
const rog = (trees, name, gear, dagger) => v('rogue', trees, name, { spec: 'rogue', opt: { classOptions: {} }, gear: `rogue/dps/gear_sets/${gear}.gear.json`, apl: 'rogue/dps/apls/default.apl.json', cons: rogC, env: PHYS, vars: { 'Use Backstab': String(!!dagger) }, race: 'RaceHuman', dist: 5 });
const war = (trees, name, g, apl, dual) => v('warrior', trees, name, { spec: 'dpsWarrior', opt: { classOptions: { ...WAR, startingRage: 50, defaultStance: 'WarriorStanceBerserker' } }, gear: `warrior/dps/gear_sets/${g}.gear.json`, apl: `warrior/dps/apls/${apl}.apl.json`, cons: dual ? { names: { ...warC.names, ohImbueId: 'DenseSharpeningStone' } } : warC, env: PHYS, race: 'RaceOrc', dist: 25, dual });
const mag = (trees, name, g, apl) => v('mage', trees, name, { spec: 'mage', opt: { classOptions: { defaultMageArmor: 'MageArmorMageArmor' } }, gear: `mage/dps/gear_sets/${g}.gear.json`, apl: `mage/dps/apls/${apl}.apl.json`, cons: magC, env: CAST, race: 'RaceUndead', dist: 20 });
const TANKENV = { ...PHYS, debuffs: { faerieFire: true, curseOfRecklessness: true, exposeArmor: true } };
export const VARIANTS = [
  war([0], 'Arms с двуръчно оръжие', 'prebis_arms', 'arms'), war([1], 'Fury с две оръжия', 'prebis_fury', 'fury', true), war([1], 'Fury с двуръчно оръжие', 'prebis_fury_2h', 'fury_2h'),
  v('warrior', [2], 'Танк', { tank: true, spec: 'protectionWarrior', opt: { classOptions: { ...WAR, defaultStance: 'WarriorStanceDefensive' } }, gear: 'warrior/protection/gear_sets/prebis_balanced.gear.json', apl: 'warrior/protection/apls/default.apl.json', cons: C({ foodId: 'SmokedDesertDumplings', mhImbueId: 'HeavyWeightstone', elixirIds: ['ElixirOfTheMongoose', 'ElixirOfGreaterDefense'] }), env: TANKENV, race: 'RaceOrc', dist: 0 }),
  v('paladin', [1], 'Танк', { tank: true, full: 'paladin/protection/defaults.siml' }),
  v('paladin', [2], 'Retribution, Unsealed Wrath', { full: 'paladin/retribution/builds/unsealed_wrath.siml', apl: 'paladin/retribution/apls/uw_sor_sof.apl.siml' }), v('paladin', [2], 'Retribution, обикновен', { full: 'paladin/retribution/builds/unsealed_wrath.siml', apl: 'paladin/retribution/apls/default.apl.siml' }), v('paladin', [0, 2], 'Holy Shock за демидж', { full: 'paladin/retribution/builds/holy_shock.siml', apl: 'paladin/retribution/apls/holy_shock.apl.siml' }),
  v('hunter', [0], 'Beast Mastery', { full: 'hunter/dps/builds/bm.siml', race: 'RaceTroll' }), v('hunter', [1], 'Marksmanship', { full: 'hunter/dps/builds/mm.siml', race: 'RaceTroll' }), v('hunter', [2], 'Survival с лък', { full: 'hunter/dps/builds/sv.siml', race: 'RaceTroll' }), v('hunter', [2], 'Survival отблизо', { full: 'hunter/dps/builds/sv_melee.siml', race: 'RaceTroll' }),
  rog([0], 'Mutilate с ками', 'muti', true), rog([1], 'Combat с бавно оръжие', 'sinister'), rog([1], 'Combat с ками', 'backstab', true), rog([2], 'Hemorrhage', 'hemo'), rog([2], 'Backstab с ками', 'backstab', true),
  v('priest', [2], 'Shadow', { full: 'priest/dps/defaults.siml' }),
  v('shaman', [0], 'Elemental', { full: 'shaman/elemental/defaults.siml' }), v('shaman', [1], 'Enhancement', { full: 'shaman/enhancement/builds/default.build.json' }),
  mag([0], 'Arcane', 'preraid', 'arcane'), mag([1], 'Fire', 'preraidFire', 'deepFire'), mag([1, 2], 'Frostfire Bolt', 'preraidFire', 'ffb'), mag([2], 'Frost', 'preraidFrost', 'frost'),
  v('warlock', [0], 'Affliction с Wrack', { full: 'warlock/dps/builds/aff_wrack.build.json' }), v('warlock', [0], 'SM/Ruin', { full: 'warlock/dps/builds/sm_ruin.build.json' }), v('warlock', [1], 'Demonology, огън', { full: 'warlock/dps/builds/demo_fire_brand.build.json' }), v('warlock', [1], 'Demonology, сянка', { full: 'warlock/dps/builds/demo_shadow_brand.build.json' }), v('warlock', [2], 'Destruction', { full: 'warlock/dps/builds/destro.build.json' }),
  v('druid', [0], 'Balance', { full: 'druid/balance/defaults.siml' }),
  v('druid', [1], 'Котка', { spec: 'feralCatDruid', opt: { assumeBleedActive: true }, gear: 'druid/feralcat/gear_sets/cat.gear.siml', apl: 'druid/feralcat/apls/adaptive.apl.siml', cons: catC, env: { ...PHYS, raidBuffs: { ...PHYS.raidBuffs, arcaneIntellect: true, battleShout: 1 }, partyBuffs: { manaSpringTotem: T }, debuffs: { judgementOfWisdom: true, sunderArmor: true, giftOfArthas: true } }, race: 'RaceTauren', dist: 25, swap: 9449 }),
  v('druid', [1], 'Мечка, танк', { tank: true, spec: 'feralBearDruid', opt: { assumeBleedActive: true }, gear: 'druid/feralbear/gear_sets/bear.gear.siml', apl: 'druid/feralbear/apls/adaptive.apl.siml', cons: catC, env: { ...TANKENV, raidBuffs: { ...PHYS.raidBuffs, battleShout: 1 } }, race: 'RaceTauren', dist: 0 }),
];
const CLS = { warrior: 'ClassWarrior', paladin: 'ClassPaladin', hunter: 'ClassHunter', rogue: 'ClassRogue', priest: 'ClassPriest', shaman: 'ClassShaman', mage: 'ClassMage', warlock: 'ClassWarlock', druid: 'ClassDruid' };
// ---- install / update ------------------------------------------------------
const exeOf = tag => path.join(DIR, tag, 'wowsimcli.exe');
async function load(tag) {
  const d = path.join(DIR, tag);
  const [p, i, n, h] = await Promise.all(['presets', 'items', 'names', 'heals'].map(f => readJ(path.join(d, f + '.json'))));
  P = p; ITEMS = i; NAMES = n; HEALS = h; core.setData({ P, ITEMS, NAMES }); sim.version = tag; sim.variants = P.variants.length; sim.dropped = P.dropped;
}
async function install(tag, asset) {
  const d = path.join(DIR, tag); await fs.mkdir(d, { recursive: true });
  const buf = Buffer.from(await (await get(asset.browser_download_url)).arrayBuffer());
  const want = asset.digest?.replace('sha256:', ''), have = createHash('sha256').update(buf).digest('hex');
  if (!want || want !== have) throw new Error('файлът на симулатора не съвпада с публикувания');
  const zip = path.join(d, 'sim.zip'); await fs.writeFile(zip, buf);
  await run(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', d, 'wowsimcli.exe']); await fs.unlink(zip);
  const RAW = `https://raw.githubusercontent.com/wowsims/forever/${tag}/`, src = path.join(d, 'src'), got = new Map();
  const file = async rel => { // saves one text file, and every file it uses
    if (got.has(rel)) return got.get(rel); const t = await (await get(RAW + 'ui/specs/' + rel)).text(); got.set(rel, t);
    const f = path.join(src, 'ui', 'specs', ...rel.split('/')); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, t);
    if (rel.endsWith('.siml')) for (const m of t.matchAll(/^use "([^"]+)"/gm)) { const u = path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])); if (u.startsWith('..')) throw new Error('странен път: ' + u); await file(u); }
    return t;
  };
  const parse = async rel => { const t = await file(rel); return rel.endsWith('.json') ? JSON.parse(t) : JSON.parse(await run(exeOf(tag), ['siml', 'parse', '-json', path.join(src, 'ui', 'specs', ...rel.split('/'))])); };
  const ids = Object.fromEntries([...(await (await get(RAW + 'ui/features/settings/model/consumables_auto_gen.ts')).text()).matchAll(/export const (\w+) = \{ id: (\d+) \}/g)].map(m => [m[1], +m[2]]));
  const encounter = (await parse('priest/dps/defaults.siml')).encounter, variants = [], dropped = [];
  for (const [i, x] of VARIANTS.entries()) {
    try {
      let b;
      if (x.full) b = structuredClone(await parse(x.full));
      else {
        const cons = {}; for (const [k, n] of Object.entries(x.cons.names)) cons[k] = Array.isArray(n) ? n.map(y => ids[y]).filter(Boolean) : ids[n] || 0;
        b = { ...structuredClone(x.env), player: { class: CLS[x.cls], race: x.race, equipment: await parse(x.gear), consumables: cons, buffs: x.env.buffs, [x.spec]: { options: x.opt }, distanceFromTarget: x.dist, reactionTimeMs: 100, profession1: 'Engineering', profession2: 'Enchanting' } };
        if (x.swap) Object.assign(b.player, { enableItemSwap: true, itemSwap: { items: Array.from({ length: 17 }, (_, s) => s === 14 ? { id: x.swap, enchant: 1896 } : {}) } });
      }
      if (x.apl) b.player.rotation = structuredClone(await parse(x.apl));
      b.player.rotation.type = 'TypeAPL'; b.player.race ||= x.race;
      if (x.vars) for (const q of b.player.rotation.valueVariables || []) if (q.name in x.vars) q.value = { const: { val: x.vars[q.name] } };
      if (x.tank) { b.player.healingModel ||= HEALING; b.player.inFrontOfTarget = true; }
      const e = { id: i, key: x.cls + ':' + x.name, cls: x.cls, trees: x.trees, name: x.name, tank: !!x.tank, encounter: b.encounter || encounter, base: { player: b.player, raidBuffs: b.raidBuffs || {}, partyBuffs: b.partyBuffs || {}, debuffs: b.debuffs || {}, tanks: b.tanks } };
      variants.push(e);
    } catch (er) { dropped.push(`${x.cls} ${x.name}: ${er.message}`); }
  }
  const trees = {};
  for (const c of Object.keys(CLS)) { const t = (await (await get(`${RAW}proto/${c}.proto`)).text()).match(/message \w+Talents \{([^]*?)\n\}/)[1]; trees[c] = [...t.matchAll(/(?:int32|bool) (\w+) = \d+ \[[^\]]*?(?:talent_max_rank\) = (\d+))?\]/g)].map(m => [norm(m[1]), +(m[2] || 1)]); }
  const db = await (await get(RAW + 'assets/database/db.json')).json();
  const items = db.items.filter(x => x.id && x.type && (x.quality ?? 1) >= 2).map(x => ({ i: x.id, n: x.name, t: x.type, q: x.quality, l: x.scalingOptions?.[0]?.ilvl || 0, r: x.reqLvl || 0, a: x.armorType || 0, w: x.weaponType || 0, h: x.handType || 0, g: x.rangedWeaponType || 0, c: x.classAllowlist || [], s: !!x.randomSuffixOptions?.length, ic: x.icon }));
  const names = { spell: {}, item: {} }; for (const x of db.spellIcons) names.spell[x.id] = x.name; for (const x of [...db.itemIcons, ...db.items]) names.item[x.id] = x.name;
  const go = await (await get(RAW + 'sim/core/spelldata/spells_auto_gen.go')).text(), heals = {};
  for (const m of go.matchAll(/\n\t\{ID: (\d+), Name: "([^"]+)"/g)) names.spell[m[1]] ||= m[2];
  for (const s of go.split(/\n\t\{ID: /).slice(1)) {
    const id = parseInt(s), dur = +(s.match(/DurationMs: (\d+)/)?.[1] || 0); let d = 0, tk = 0, per = 0, ab = 0, dm = 0;
    for (const e of s.matchAll(/\{ID: \d+, SpellID: \d+.*?\},?\n/g)) { const t = e[0], k = +(t.match(/SPCoef: ([\d.]+)/)?.[1] || 0); if (/E_HEAL\b/.test(t)) d ||= k; else if (/A_PERIODIC_HEAL\b/.test(t)) { tk = k; per = +(t.match(/PeriodMs: (\d+)/)?.[1] || 0); } else if (/A_SCHOOL_ABSORB/.test(t)) ab = k; else if (/E_DUMMY/.test(t)) dm ||= k; }
    if (d || tk || ab || dm) heals[id] = { d, tk, per, dur, ab, dm };
  }
  if (Object.keys(heals).length < 100 || items.length < 1000) throw new Error('непълни данни от симулатора');
  P = { variants, trees, dropped }; // try each one before it is offered
  for (const x of [...variants]) { try { const r = await simulate({ tag, variant: x, iterations: 50 }); if (!(r.dps > 1)) throw new Error('няма резултат'); } catch (e) { dropped.push(`${x.cls} ${x.name}: ${e.message}`); variants.splice(variants.indexOf(x), 1); } }
  if (variants.length < VARIANTS.length * .7) throw new Error('новата версия не мина проверката: ' + dropped.slice(0, 3).join('; '));
  for (const [n, o] of Object.entries({ presets: P, items, names, heals })) await write(path.join(d, n + '.json'), JSON.stringify(o));
}
export async function updateSim(force) {
  if (sim.running) return; sim.running = true;
  try {
    await fs.mkdir(DIR, { recursive: true }); const st = await readJ(STATE).catch(() => ({}));
    if (!P && st.tag && existsSync(exeOf(st.tag))) await load(st.tag);
    sim.checked = st.checked || null;
    if (!force && P && Date.now() - Date.parse(st.checked || 0) < 20 * 3600e3) return;
    const rel = await (await get('https://api.github.com/repos/wowsims/forever/releases/latest')).json();
    const tag = String(rel.tag_name), asset = rel.assets?.find(a => a.name === 'wowsimcli_windows_amd64.zip');
    if (!/^v[\d.]+$/.test(tag) || !asset || !asset.browser_download_url.startsWith('https://github.com/wowsims/forever/releases/download/')) throw new Error('няма подходяща версия');
    if (tag !== st.tag || !P) { const old = { P, ITEMS, NAMES, HEALS }; try { await install(tag, asset); await load(tag); } catch (e) { ({ P, ITEMS, NAMES, HEALS } = old); core.setData({ P, ITEMS, NAMES }); throw e; } }
    sim.checked = new Date().toISOString(); sim.error = null; await write(STATE, JSON.stringify({ tag, checked: sim.checked }));
    for (const d of await fs.readdir(DIR)) if (/^v[\d.]+$/.test(d) && d !== tag) await fs.rm(path.join(DIR, d), { recursive: true, force: true }).catch(() => {});
  } catch (e) { sim.error = String(e.message || e); } finally { sim.running = false; }
}

// ---- running ---------------------------------------------------------------
let queue = Promise.resolve();
export function simulate(o) {
  const job = queue.then(async () => {
    const f = path.join(os.tmpdir(), 'fp-' + randomUUID()), tag = o.tag || sim.version;
    try {
      await fs.writeFile(f + '.json', JSON.stringify(request(o))); await run(exeOf(tag), ['sim', '--infile', f + '.json', '--outfile', f + '.out'], 90000);
      const r = await readJ(f + '.out');
      return core.result(r, o);
    } finally { for (const e of ['.json', '.out']) fs.unlink(f + e).catch(() => {}); }
  });
  queue = job.catch(() => {}); return job;
}
export const info = (cls, data) => P ? { ready: true, ...sim, ...core.info(cls, data) } : { ready: false, ...sim };
export const fromWeb = async (cls, data, q) => simulate(core.prepare(cls, data, q));
export const heals = ids => Object.fromEntries(ids.filter(i => HEALS?.[i]).map(i => [i, HEALS[i]]));
