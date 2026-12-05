// Healing per spell. Base numbers come from the tooltips, scaling from the game files (read by WoWSims), talents from their text.
import { spellAt } from './engine.js';
const HEALERS = {
  priest: ['Lesser Heal', 'Heal', 'Flash Heal', 'Greater Heal', 'Penance', 'Renew', 'Power Word: Shield', 'Prayer of Healing', 'Prayer of Mending', 'Holy Nova'],
  paladin: ['Flash of Light', 'Holy Light', 'Holy Shock'], shaman: ['Lesser Healing Wave', 'Healing Wave', 'Chain Heal', 'Riptide'],
  druid: ['Healing Touch', 'Regrowth', 'Rejuvenation', 'Wild Growth'] };
export const canHeal = c => !!HEALERS[c];
const N = s => Number(String(s).replace(/,/g, ''));
const HOLY = c => c === 'priest' || c === 'paladin';

// A talent rank's text -> list of effects on healing spells; null when it has none we can count.
export function effects(cls, text) {
  const out = [], list = s => s.split(/,\s*(?:and\s+)?|\s+and\s+/).map(x => x.trim()).filter(Boolean);
  const add = (kind, v, who) => out.push({ kind, v: Number(v), who });
  const named = s => { const k = list(s.replace(/\bspells?\b|\byour\b/g, '')).filter(x => HEALERS[cls].includes(x)); return k.length ? n => k.includes(n) : null; };
  let m;
  if (/ when cast on | cast directly|for your next|reduce the cast time of your next|your next/i.test(text)) return null;
  if ((m = text.match(/amount healed by your ([^.]*?) spells? by (\d+)%/i))) { const w = named(m[1]); if (w) add('heal', m[2], w); }
  else if ((m = text.match(/amount healed by your spells by (\d+)%/i))) add('heal', m[1], () => true);
  if ((m = text.match(/effect(?:iveness)? of (?:all )?your healing spells by (\d+)%/i))) add('heal', m[1], () => true);
  if ((m = text.match(/periodic damage and healing done by your spells and abilities by (\d+)%/i))) add('hot', m[1], () => true);
  if ((m = text.match(/healing of your instant cast spells by (\d+)%/i))) add('inst', m[1], () => true);
  if ((m = text.match(/absorbed by your Power Word: Shield by (\d+)%/i))) add('heal', m[1], n => n === 'Power Word: Shield');
  if ((m = text.match(/critical (?:effect|strike) chance of your ([^.]*?) spells? by (\d+)%/i))) { const s = m[1].trim(), w = /^healing$/i.test(s) || (/^Holy$/i.test(s) && HOLY(cls)) ? () => true : named(s); if (w) add('crit', m[2], w); }
  if ((m = text.match(/critical strike chance with all spells and attacks by (\d+)%|critical strike with all spells and attacks by (\d+)%/i))) add('crit', m[1] || m[2], () => true);
  if ((m = text.match(/critical strike healing bonus of your Holy spells by (\d+)%/i))) add('cm', m[1], () => true);
  if ((m = text.match(/cast(?:ing)? time of your ([^.]*?) spells? by ([\d.]+) sec/i))) { const w = named(m[1]); if (w) add('cast', m[2], w); }
  if ((m = text.match(/mana cost of your healing spells by (\d+)%/i))) add('cost', m[1], () => true);
  else if ((m = text.match(/mana cost of your ([^.]*?) spells? by (\d+)%/i))) { const w = named(m[1].replace(/instant cast/i, '')); if (w) add('cost', m[2], w); if (/instant cast/i.test(m[1])) add('costi', m[2], () => true); }
  else if ((m = text.match(/mana cost of all instant cast spells(?: and abilities)? by (\d+)%/i))) add('costi', m[1], () => true);
  return out.length ? out : null;
}
function evalSpell(name, s, cls, fx, st, coefs, reqLvl) {
  const head = s.l.flat().join(' '), t = s.d, c = coefs[s.id];
  const inst = /Instant/.test(head), chan = /Channeled/.test(head), baseCast = N(head.match(/([\d.]+) sec cast/)?.[1] ?? 0), cost0 = N(head.match(/([\d,]+) Mana/)?.[1] ?? 0);
  const sumOf = (k, n = name) => fx.filter(e => e.kind === k && e.who(n)).reduce((a, e) => a + e.v, 0);
  let direct = 0, hot = 0, ticks = 1, targets = 1, m;
  if (name === 'Penance') { m = t.match(/or ([\d,]+) healing/); if (!m) return null; direct = N(m[1]); ticks = 3; }
  else if (name === 'Power Word: Shield') { m = t.match(/absorb\w* (?:up to )?([\d,]+)/i); if (!m) return null; direct = N(m[1]); }
  else if (name === 'Holy Shock') { m = t.match(/or ([\d,]+) to ([\d,]+) healing/); if (!m) return null; direct = (N(m[1]) + N(m[2])) / 2; }
  else if (name === 'Holy Nova') { m = t.match(/party members within \d+ yards for ([\d,]+) to ([\d,]+)/); if (!m) return null; direct = (N(m[1]) + N(m[2])) / 2; targets = 5; }
  else if (name === 'Prayer of Mending') { m = t.match(/heals them for ([\d,]+)/); if (!m) return null; direct = N(m[1]); targets = 1 + N(t.match(/Jumps up to (\d+)/)?.[1] ?? 0); if (targets > 5) targets = 5; }
  else {
    if ((m = t.match(/for ([\d,]+) to ([\d,]+)/))) direct = (N(m[1]) + N(m[2])) / 2;
    if ((m = t.match(/([\d,]+)(?: damage)? over (\d+) sec/))) hot = N(m[1]);
    if (!direct && !hot) return null;
    if (/and their party/.test(t)) targets = 5;
  }
  let assumed = !c, kd = 0, kh = 0;
  const dur = N(t.match(/over (\d+) sec/)?.[1] ?? 0);
  if (c) { kd = c.d || c.ab || (direct ? c.dm : 0); kh = c.tk && c.per ? c.tk * Math.round((dur * 1000 || c.dur) / c.per) : 0; }
  if (direct && !kd) { kd = Math.min(1, Math.max(1.5, baseCast || 1.5) / 3.5) / (name === 'Penance' ? 1.5 : 1); assumed = true; if (targets > 1) kd /= 2; }
  if (hot && !kh) { kh = Math.min(1, dur / 15); assumed = true; }
  // Classic/Forever downranking penalty for spells learned below level 20
  const pen = reqLvl && reqLvl < 20 ? Math.max(0.25, 1 - (20 - reqLvl) * 0.0375) : 1;
  kd *= pen; kh *= pen;
  const mul = (1 + sumOf('heal') / 100) * (inst ? 1 + sumOf('inst') / 100 : 1);
  const crit = Math.min(1, st.crit / 100 + sumOf('crit') / 100), cm = .5 * (1 + sumOf('cm') / 100), shield = name === 'Power Word: Shield';
  const dv = direct ? (direct + kd * st.hp) * mul * ticks * (shield ? 1 : 1 + crit * cm) : 0, hv = hot ? (hot + kh * st.hp) * mul * (1 + sumOf('hot') / 100) : 0;
  const bounce = name === 'Chain Heal' ? 1.75 : targets, cast = Math.max(1.5, chan ? 2 : baseCast - sumOf('cast')), cost = cost0 * (1 - Math.min(90, sumOf('cost') + (inst ? sumOf('costi') : 0)) / 100);
  const total = (dv + hv) * bounce;
  return { name, direct: dv, hot: hv, targets: name === 'Chain Heal' ? 3 : targets, total, cast, hps: total / cast, cost, hpm: cost ? total / cost : 0, assumed, rank: s.r, reqLvl };
}
function collectFx(cls, T, ranks) {
  const fx = [], used = [], skipped = [];
  for (const x of T) { const n = ranks[x.key]; if (!n) continue; const e = effects(cls, x.desc[n - 1]); if (e) { fx.push(...e); used.push(x.name); } else if (/heal|absorb/i.test(x.desc[n - 1])) skipped.push(x.name); }
  return { fx, used, skipped };
}
export function calc(d, cls, T, ranks, st, lvl, coefs) {
  const { fx, used, skipped } = collectFx(cls, T, ranks);
  const known = n => { const t = T.find(x => x.name === n); return !t || (ranks[t.key] || 0) > 0; }, rows = [];
  for (const name of HEALERS[cls]) {
    if (!known(name)) continue; const s = spellAt(d, name, lvl); if (!s) continue;
    const reqLvl = Number((s.lv || '').match(/level (\d+)/)?.[1] ?? 1);
    const row = evalSpell(name, s, cls, fx, st, coefs, reqLvl);
    if (row) rows.push(row);
  }
  return { rows, used, skipped };
}
export function calcRanks(d, cls, T, ranks, st, lvl, coefs, spellName) {
  const { fx } = collectFx(cls, T, ranks);
  const list = [];
  for (const k in d.spell_desc) {
    const parts = k.split('|');
    if (parts[1] !== spellName) continue;
    const s = d.spell_desc[k], reqLvl = Number((s.lv || '').match(/level (\d+)/)?.[1] ?? 1);
    if (reqLvl > lvl) continue;
    const row = evalSpell(spellName, s, cls, fx, st, coefs, reqLvl);
    if (row) { row.rank = row.rank || parts[2] || ''; list.push(row); }
  }
  return list.sort((a, b) => a.reqLvl - b.reqLvl || (parseInt(a.rank?.match(/\d+/)?.[0] || 0) - parseInt(b.rank?.match(/\d+/)?.[0] || 0)));
}
