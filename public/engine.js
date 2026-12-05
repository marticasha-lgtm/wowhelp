// Talent rules (all classes) + damage model (Rogue). Numbers come from the data's tooltip text.
export const flat = d => d.talents.trees.flatMap((t, ti) => t.talents.map(x => ({ ...x, tree: ti, key: ti + ':' + x.name, reqKey: x.req ? ti + ':' + x.req : null })));
export const sum = r => Object.values(r).reduce((a, b) => a + b, 0);
export const pointsAt = lvl => Math.max(0, lvl - 9);
const inTree = (T, r, ti, maxRow = 99) => T.reduce((a, x) => a + (x.tree === ti && x.row < maxRow ? r[x.key] || 0 : 0), 0);

export function canAdd(T, r, x, max = 51) {
  if (sum(r) >= max || (r[x.key] || 0) >= x.max) return false;
  if (inTree(T, r, x.tree, x.row) < 5 * (x.row - 1)) return false;
  if (x.reqKey) { const q = T.find(y => y.key === x.reqKey); if ((r[q.key] || 0) < q.max) return false; }
  return true;
}
export const legal = (T, r, max = 51) => sum(r) <= max && T.every(x => {
  const n = r[x.key] || 0; if (!n) return true;
  if (n > x.max || inTree(T, r, x.tree, x.row) < 5 * (x.row - 1)) return false;
  return !x.reqKey || (r[x.reqKey] || 0) === T.find(y => y.key === x.reqKey).max;
});
export const canRemove = (T, r, x) => (r[x.key] || 0) > 0 && legal(T, { ...r, [x.key]: r[x.key] - 1 });

// ---- reading tooltips -------------------------------------------------------
export const KNOWN_ROGUE = ['Improved Gouge','Remorseless Attacks','Malice','Ruthlessness','Improved Expose Armor','Improved Slice and Dice','Vigor','Blood Splatter','Lethality','Vile Poisons','Cold Blood','Improved Poisons','Relentless Strikes','Venom','Improved Kidney Shot','Seal Fate','Mutilate','Coup de Grace','Efficient Strikes','Lightning Reflexes','Puncturing Wounds','Deflection','Precision','Improved Sprint','Endurance','Riposte','Composure','Improved Kick','Flawless Execution','Weapon Expertise','Aggression','Dual Wield Specialization','Blade Flurry','Hack and Slash','Flash of Steel','Adrenaline Rush','Setup','Master of Deception','Opportunity','Dirty Deeds','Camouflage','Improved Ambush','Dirty Tricks','Initiative','Premeditation','Serrated Blades','Elusiveness','Ghostly Strike','Quick Getaway','Heightened Senses','Preparation','Hemorrhage','Boot Knife','Death Mark'];
const num = s => Number(String(s).replace(/,/g, ''));
export function spellAt(d, name, lvl) {
  let best = null, bl = -1;
  for (const k in d.spell_desc) {
    if (k.split('|')[1] !== name) continue;
    const s = d.spell_desc[k], l = Number((s.lv || '').match(/level (\d+)/)?.[1] ?? 1);
    if (l <= lvl && l >= bl) { best = s; bl = l; }
  }
  return best;
}
const head = s => (s?.l || []).flat().join(' ');

// Everything the model needs at this level; `warn` lists text it could not read.
export function readRogue(d, lvl, warn = new Set()) {
  const get = (name, re, min = 1) => {
    const s = spellAt(d, name, lvl); if (!s) return null;
    const m = s.d.match(re); if (!m) { warn.add(name); return null; }
    return { v: m.slice(1).map(num), e: num(head(s).match(/(\d+) Energy/)?.[1] ?? 0), cd: num(head(s).match(/(\d+) sec cooldown/)?.[1] ?? 0) };
  };
  const S = {
    amb: get('Ambush', /(\d+)% weapon damage plus ([\d,]+)/), bs: get('Backstab', /(\d+)% weapon damage plus ([\d,]+)/),
    ss: get('Sinister Strike', /causes ([\d,]+) damage/), sh: get('Shank', /(\d+)% weapon damage and generating (\d+) Energy/),
    mut: get('Mutilate', /(\d+)% weapon damage plus an additional ([\d,]+)[^]*?increased by (\d+)%/),
    gs: get('Ghostly Strike', /(\d+)% \((\d+)%/), hemo: get('Hemorrhage', /(\d+)% weapon damage \((\d+)%/),
    poised: get('Poised', /by (\d+)/), premed: get('Premeditation', /Adds (\d+)/),
    vanish: !!spellAt(d, 'Vanish', lvl),
  };
  for (const [k, n] of [['ev', 'Eviscerate'], ['dm', 'Death Mark']]) {
    const s = spellAt(d, n, lvl); if (!s) { S[k] = null; continue; }
    const re = k === 'ev' ? /(\d) points?\s*: ([\d,]+)-([\d,]+)/g : /(\d) points?\s*: (\d+)% stored, ([\d,]+)/g;
    const rows = [...s.d.matchAll(re)]; if (rows.length !== 5) { warn.add(n); S[k] = null; continue; }
    S[k] = { e: num(head(s).match(/(\d+) Energy/)?.[1] ?? 0), rows: rows.map(m => k === 'ev' ? (num(m[2]) + num(m[3])) / 2 : [num(m[2]) / 100, num(m[3])]) };
  }
  return S;
}

const TAL = { // name: [regexp over the rank's text, scale]
  Malice: [/by (\d+)%/], Ruthlessness: [/(\d+)% chance/], Vigor: [/by (\d+)/], Lethality: [/by (\d+)%/], 'Relentless Strikes': [/(\d+)% chance per/],
  'Seal Fate': [/(\d+)% chance/], 'Coup de Grace': [/by (\d+)%/], 'Efficient Strikes': [/by (\d+)/], 'Puncturing Wounds': [/Backstab by (\d+)%[^]*Mutilate by (\d+)%[^]*a (\d+)% chance/],
  Composure: [/by (\d+)/], 'Flawless Execution': [/by (\d+)/], Aggression: [/by (\d+)%/], 'Dual Wield Specialization': [/by (\d+)%/], 'Hack and Slash': [/Dagger\/Fist[^]*?by (\d+)%/],
  Precision: [/by (\d+)%/], 'Flash of Steel': [/by (\d+)[^]*by ([\d.]+) sec/], Opportunity: [/by (\d+)%/], 'Improved Ambush': [/by (\d+)%/], Initiative: [/(\d+)% chance/],
  'Serrated Blades': [/ignore (\d+)%/], 'Boot Knife': [/(\d+)% chance to add (\d+)/],
};
export function readTalents(T, r, warn = new Set()) {
  const o = {};
  for (const x of T) {
    const n = r[x.key] || 0, t = TAL[x.name]; if (!t) { o[x.name] = n ? [1] : null; continue; }
    const m = n ? x.desc[n - 1].match(t[0]) : null;
    if (n && !m) warn.add(x.name);
    o[x.name] = m ? m.slice(1).map(Number) : null;
  }
  return o;
}

export const DEF = { ap: 1200, crit: 30, armor: 2200, mhMin: 73, mhMax: 137, mhSpeed: 1.8, mhDagger: true, ohMin: 57, ohMax: 107, ohSpeed: 1.6, ohDagger: true, race: '', scale: false };
export const GOALS = {
  burst4: { name: 'Бърст за 4 секунди', win: 4, cds: true }, burst7: { name: 'Бърст за 7 секунди', win: 7, cds: true }, burst12: { name: 'Бърст за 12 секунди', win: 12, cds: true },
  level: { name: 'Вдигане на нива, сам', win: 20, cds: false, solo: true, white: true }, behind: { name: 'Дълъг бой, зад целта', win: 25, cds: false, white: true },
};
// ASSUMED, not confirmed for Forever: Eviscerate gains 3% of AP per combo point,
// dagger attacks use speed 1.7 (other one-handers 2.4) for AP, off-hand does 50%,
// specials never miss, dual-wield white swings miss 24%.
const EV_AP = 0.03;

export function build(d, T, ranks, st, lvl) {
  const warn = new Set(), S = readRogue(d, lvl, warn), t = readTalents(T, ranks, warn);
  const p = (n, i = 0) => t[n]?.[i] || 0, pc = (n, i) => p(n, i) / 100;
  const f = st.scale ? lvl / 60 : 1;
  const ap = st.ap * f * (/^Orc/.test(st.race) ? 1.1 : 1);   // Blood Fury up
  const armor = st.armor * f * (1 - pc('Serrated Blades')), k = 1 - armor / (armor + 400 + 85 * lvl);
  const norm = dg => (dg ? 1.7 : 2.4), avg = (a, b) => (a + b) / 2 * f;
  const mhA = avg(st.mhMin, st.mhMax), ohA = avg(st.ohMin, st.ohMax);
  const mh = mhA + ap / 14 * norm(st.mhDagger), ohf = 0.5 * (1 + pc('Dual Wield Specialization')), oh = (ohA + ap / 14 * norm(st.ohDagger)) * ohf;
  const c = st.crit / 100 + pc('Malice') + (st.mhDagger ? pc('Hack and Slash') : 0), cl = x => Math.min(1, x);
  const lm = 2 + pc('Lethality'), opp = 1 + pc('Opportunity'), H = {}, has = n => !!t[n];
  const sp = (key, raw, crit, mult, e) => { H[key] = { raw, crit: cl(crit), mult, e: Math.max(0, e), hit: raw * k, critHit: raw * mult * k }; };
  if (S.amb && st.mhDagger) sp('amb', (S.amb.v[0] / 100 * mh + S.amb.v[1]) * opp, c + pc('Improved Ambush'), 2, S.amb.e);
  if (S.bs && st.mhDagger) sp('bs', (S.bs.v[0] / 100 * mh + S.bs.v[1]) * opp, c + pc('Puncturing Wounds'), lm, S.bs.e);
  if (S.ss) sp('ss', mh + S.ss.v[0], c, lm, S.ss.e - p('Efficient Strikes')), H.ss.raw *= 1 + pc('Aggression'), H.ss.hit *= 1 + pc('Aggression'), H.ss.critHit *= 1 + pc('Aggression');
  if (S.sh) sp('sh', S.sh.v[0] / 100 * oh, c, 2, S.sh.e);
  if (S.mut && has('Mutilate') && st.mhDagger && st.ohDagger) sp('mut', (S.mut.v[0] / 100 * mh + S.mut.v[1] + S.mut.v[0] / 100 * oh + S.mut.v[1] * ohf) * opp * (1 + S.mut.v[2] / 100), c + pc('Puncturing Wounds', 1), lm, S.mut.e);
  if (S.gs && has('Ghostly Strike')) sp('gs', S.gs.v[st.mhDagger ? 1 : 0] / 100 * mh, c, lm, S.gs.e);
  if (S.hemo && has('Hemorrhage')) sp('hemo', S.hemo.v[st.mhDagger ? 1 : 0] / 100 * mh, c, lm, S.hemo.e - p('Efficient Strikes'));
  const evm = (1 + pc('Coup de Grace')) * (1 + pc('Aggression'));
  const ev = S.ev ? cp => { const i = Math.min(4, Math.floor(cp)) - 1, fr = cp - Math.floor(cp), R = S.ev.rows; const base = cp >= 5 ? R[4] : R[i] + (R[i + 1] - R[i]) * fr; return (base + EV_AP * cp * ap) * evm; } : null;
  if (ev) sp('ev', ev(5), c, 2, S.ev.e - p('Flawless Execution'));
  const wdps = ((mhA / st.mhSpeed + ap / 14) + (ohA / st.ohSpeed + ap / 14) * ohf) * (1 - .24 + pc('Precision')) * (1 + c) * k;
  return { S, H, t, p, pc, has, k, armor, c, ev, warn, wdps, lvl };
}

export const LABEL = { amb: 'Ambush', bs: 'Backstab', ss: 'Sinister Strike', sh: 'Shank', mut: 'Mutilate', gs: 'Ghostly Strike', hemo: 'Hemorrhage', ev: 'Eviscerate' };

// Search (beam) for the order of buttons with the most expected damage.
export function simulate(B, goal, beam = 60) {
  const { H, S, p, pc, has, k, ev } = B, max = 100 + p('Vigor'), cds = goal.cds;
  const poised = S.poised ? S.poised.v[0] + p('Composure') : 0;
  const start = { t: 0, e: max, cp: 0, dmg: 0, st: true, poised, cb: cds && has('Cold Blood'), cba: false, van: cds && S.vanish, prep: cds && has('Preparation'), pm: cds && has('Premeditation') && S.premed, sh: -99, gh: -99, gsw: false, dm: null, dmUsed: false, log: null };
  const cbN = ['amb', 'bs', 'ev', 'mut', 'ss'];
  let best = start;
  const layers = Array.from({ length: goal.win + 1 }, () => new Map());
  const step = (x, o, e, adv) => {
    const y = { ...x, ...o }; y.t = x.t + adv;
    y.e = Math.min(max, y.e) ; y.e = Math.min(max, y.e + 10 * adv);
    if (goal.white) y.dmg += B.wdps * adv;
    if (e) y.log = { e: { ...e, t: x.t }, p: x.log };
    if (y.dm && y.t >= y.dm.t + 6) { const v = Math.min(y.dm.cap, y.dm.s); y.dmg += v; y.log = { e: { n: 'Death Mark избухва', d: v, t: y.t }, p: y.log }; y.dm = null; }
    return y;
  };
  const put = y => {
    if (y.t > goal.win) return false;
    if (y.dmg > best.dmg) best = y;
    if (y.t >= goal.win) return false;
    const key = [Math.floor(y.e / 2), Math.round(y.cp * 5), y.st, y.cb, y.cba, y.van, y.prep, y.pm, y.gsw, y.sh, y.gh, y.dm ? y.dm.t : y.dmUsed].join(), L = layers[y.t], o = L.get(key);
    if (o && o.dmg >= y.dmg) return false;
    L.set(key, y); return true;
  };
  const u = (H.ev ? H.ev.hit / 6 : 30), eu = u / 25, left = y => Math.min(1, (goal.win - y.t) / 4);
  const sc = y => y.dmg + left(y) * (y.e * eu + y.cp * u + ((y.cb ? 1 : 0) + (y.cba ? 1 : 0)) * u * 2 + (y.van ? u * 2 : 0) + (y.prep ? u * 3 : 0) + (y.pm ? u * 1.5 : 0) + (y.st ? u : 0)) + (y.dm ? Math.min(y.dm.cap, y.dm.s) * .8 + u : 0);
  put(start);
  for (let t = 0; t < goal.win; t++) {
    let open = [...layers[t].values()].sort((a, b) => sc(b) - sc(a)).slice(0, beam);
   for (let depth = 0; open.length && depth < 5; depth++) {
    const nx = [];
    for (const x of open) {
      const hit = (key, cpAdd, o = {}, energyBack = 0, raw) => {
        const h = H[key]; if (!h) return; const cost = Math.max(0, h.e - x.poised); if (x.e < cost) return;
        const cb = x.cba && cbN.includes(key), cr = cb ? 1 : h.crit, v = (raw ?? h.raw) * (1 + cr * (h.mult - 1)) * k;
        const extra = cpAdd > 0 && key !== 'sh' ? pc('Seal Fate') * cr : 0;
        const y = { e: x.e - cost + energyBack, cp: Math.min(5, x.cp + cpAdd + extra), dmg: x.dmg + v, st: false, poised: 0, cba: cb ? false : x.cba, ...o };
        if (x.dm) y.dm = { ...x.dm, s: x.dm.s + v * x.dm.f };
        nx.push(step(x, y, { n: LABEL[key], d: v, cb, cp: key === 'ev' ? x.cp : undefined }, 1));
      };
      if (x.cb && !x.cba) nx.push(step(x, { cb: false, cba: true }, { n: 'Cold Blood' }, 0));
      if (x.pm && x.cp <= 3) nx.push(step(x, { pm: false, cp: x.cp + S.premed.v[0] }, { n: 'Premeditation' }, 0));
      if (x.van && !x.st && x.t > 0) nx.push(step(x, { van: false, st: true }, { n: 'Vanish' }, 0));
      if (x.prep && !x.van) nx.push(step(x, { prep: false, van: S.vanish, cb: has('Cold Blood'), pm: !!(has('Premeditation') && S.premed), sh: -99, gh: -99 }, { n: 'Preparation' }, 1));
      if (x.st || x.gsw) hit('amb', 1 + pc('Initiative'), { gsw: false });
      if (!goal.solo) hit('bs', 1 + pc('Puncturing Wounds', 2));
      hit('ss', 1); hit('mut', 2); hit('hemo', 1);
      if (S.sh && x.t - x.sh >= S.sh.cd - p('Flash of Steel', 1)) hit('sh', pc('Boot Knife') * p('Boot Knife', 1), { sh: x.t }, S.sh.v[1] + p('Flash of Steel'));
      if (S.gs && x.t - x.gh >= S.gs.cd) hit('gs', 1, { gh: x.t, gsw: true });
      if (ev && x.cp >= 1) hit('ev', 0, { cp: pc('Ruthlessness') }, 25 * Math.min(1, pc('Relentless Strikes') * x.cp), ev(x.cp));
      if (S.dm && has('Death Mark') && !x.dmUsed && x.cp >= 2 && x.e >= S.dm.e - x.poised) {
        const i = Math.floor(x.cp) - 1, m = 1 + pc('Coup de Grace');
        nx.push(step(x, { cp: pc('Ruthlessness'), e: x.e - Math.max(0, S.dm.e - x.poised) + 25 * Math.min(1, pc('Relentless Strikes') * x.cp), poised: 0, st: x.st, dmUsed: true, dm: { t: x.t, s: 0, f: S.dm.rows[i][0] * m, cap: S.dm.rows[i][1] * m } }, { n: 'Death Mark', cp: x.cp }, 1));
      }
      nx.push(step(x, {}, null, 1));
    }
    open = [];
    for (const y of nx) if (put(y) && y.t === t) open.push(y);
   }
  }
  const log = []; for (let l = best.log; l; l = l.p) log.unshift(l.e);
  return { dmg: best.dmg, t: best.t, log };
}

// ---- picking talents --------------------------------------------------------
export const USEFUL = ['Malice', 'Ruthlessness', 'Vigor', 'Lethality', 'Cold Blood', 'Relentless Strikes', 'Seal Fate', 'Mutilate', 'Coup de Grace', 'Efficient Strikes', 'Puncturing Wounds', 'Precision', 'Composure', 'Flawless Execution', 'Aggression', 'Dual Wield Specialization', 'Hack and Slash', 'Flash of Steel', 'Opportunity', 'Improved Ambush', 'Initiative', 'Premeditation', 'Serrated Blades', 'Ghostly Strike', 'Preparation', 'Hemorrhage', 'Boot Knife', 'Death Mark'];

// Rogue talents this model was written against; anything else is flagged as "not counted".
export const unknownRogue = (d, known) => flat(d).filter(x => !known.includes(x.name)).map(x => x.name);

// Smallest legal set of points containing `names` fully, on top of `base`.
export function expand(T, names, base = {}, max = 51) {
  const r = { ...base }, want = new Set(names);
  for (const x of T) if (want.has(x.name)) for (let y = x; y; y = y.reqKey ? T.find(z => z.key === y.reqKey) : null) r[y.key] = y.max;
  const wanted = new Set(Object.keys(r).filter(k => r[k]));
  for (let ti = 0; ti < 3; ti++) for (let row = 2; row <= 7; row++) {
    if (!T.some(x => x.tree === ti && x.row >= row && wanted.has(x.key))) break;
    let need = 5 * (row - 1) - inTree(T, r, ti, row);
    for (const x of T.filter(x => x.tree === ti && x.row < row && !x.passiveSkip).sort((a, b) => b.row - a.row)) {
      while (need > 0 && (r[x.key] || 0) < x.max) {
        const t = { ...r, [x.key]: (r[x.key] || 0) + 1 };
        if (inTree(T, r, ti, x.row) < 5 * (x.row - 1) || (x.reqKey && (r[x.reqKey] || 0) < T.find(z => z.key === x.reqKey).max)) break;
        Object.assign(r, t); need--;
      }
    }
    if (need > 0) return null;
  }
  return legal(T, r, max) ? r : null;
}
export function fill(T, r, max = 51, prefer = USEFUL) {
  r = { ...r };
  const order = [...T].sort((a, b) => (prefer.includes(b.name) - prefer.includes(a.name)));
  for (let go = true; go && sum(r) < max;) { go = false; for (const x of order) while (canAdd(T, r, x, max)) { r[x.key] = (r[x.key] || 0) + 1; go = true; } }
  return r;
}

export function optimise(d, st, goalId, { base = {}, lvl = 60, runs = 10, capstone = null, onProgress } = {}) {
  const T = flat(d), goal = GOALS[goalId], max = pointsAt(lvl), memo = new Map();
  const cap = capstone != null && max >= 31 ? T.find(x => x.tree === capstone && x.row === 7)?.name || null : null;
  const names = [...new Set([...(cap ? [cap] : []), ...USEFUL])].filter(n => T.some(x => x.name === n));
  const val = s => {
    if (cap && !s.has(cap)) return -1;
    const k = [...s].sort().join();
    if (!memo.has(k)) { const r = expand(T, s, base, max); memo.set(k, r ? simulate(build(d, T, r, st, lvl), goal, 40).dmg - sum(r) * 1e-3 : -1); }
    return memo.get(k);
  };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let top = null, topV = -1; const finals = [];
  for (let i = 0; i < runs; i++) {
    let s = new Set(cap ? [cap] : []);
    const starts = [['Malice', 'Cold Blood', 'Opportunity', 'Improved Ambush', 'Initiative', 'Premeditation', 'Serrated Blades', 'Coup de Grace'],
      ['Malice', 'Ruthlessness', 'Vigor', 'Cold Blood', 'Relentless Strikes', 'Opportunity', 'Improved Ambush', 'Initiative', 'Premeditation', 'Serrated Blades', 'Preparation', 'Coup de Grace'],
      ['Malice', 'Lethality', 'Cold Blood', 'Seal Fate', 'Mutilate', 'Opportunity', 'Coup de Grace'], ['Malice', 'Opportunity', 'Improved Ambush', 'Initiative', 'Premeditation', 'Preparation', 'Boot Knife', 'Death Mark', 'Coup de Grace']];
    if (i && starts[i - 1]) { const a = new Set([...(cap ? [cap] : []), ...starts[i - 1]]); if (val(a) >= 0) s = a; }
    else if (i) for (const n of names.map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(a => a[1])) { const a = new Set(s).add(n); if (val(a) >= 0) s = a; }
    let cur = val(s);
    for (;;) {
      let bs = null, bv = cur + 1e-6;
      const tryS = a => { const v = val(a); if (v > bv) { bv = v; bs = a; } };
      for (const n of names) if (s.has(n)) { if (n === cap) continue; const a = new Set(s); a.delete(n); tryS(a); } else {
        tryS(new Set(s).add(n));
        for (const m of s) { if (m === cap) continue; const a = new Set(s).add(n); a.delete(m); tryS(a); }
      }
      if (!bs && cur <= 0) { for (const a of names) for (const b of names) if (a < b) tryS(new Set([...(cap ? [cap] : []), a, b])); }
      if (!bs) break; s = bs; cur = bv;
    }
    finals.push(s); onProgress?.((i + 1) / runs);
  }
  for (const s of finals) { const r = expand(T, s, base, max); if (!r) continue; const q = fill(T, r, max), v = simulate(build(d, T, q, st, lvl), goal, 250).dmg; if (v > topV) { topV = v; top = q; } }
  return { ranks: top || fill(T, cap ? (expand(T, [cap], base, max) || base) : base, max), dmg: topV };
}

// Order of points: always legal; next goes the target talent giving most damage per point.
export function orderFor(d, st, goalId, target, rogue, base = {}, prio = []) {
  const T = flat(d), goal = GOALS[goalId], out = []; let r = { ...base };
  const total = sum(target), mainPts = [0, 1, 2].map(i => inTree(T, target, i));
  const value = (rk, lvl) => simulate(build(d, T, rk, { ...st, scale: true }, lvl), goal, 8).dmg;
  const path = x => { // cheapest legal list of target points ending with x maxed
    let q = { ...r }, list = [];
    const add = y => { q[y.key] = (q[y.key] || 0) + 1; list.push(y); };
    const reach = y => {
      if ((q[y.key] || 0) >= target[y.key]) return true;
      if (y.reqKey && !reach(T.find(z => z.key === y.reqKey))) return false;
      for (let guard = 0; inTree(T, q, y.tree, y.row) < 5 * (y.row - 1); guard++) {
        const c = T.filter(z => z.tree === y.tree && z.row < y.row && (q[z.key] || 0) < (target[z.key] || 0) && canAdd(T, q, z)).sort((a, b) => USEFUL.includes(b.name) - USEFUL.includes(a.name) || a.row - b.row)[0];
        if (!c || guard > 60) return false; add(c);
      }
      while ((q[y.key] || 0) < target[y.key]) { if (!canAdd(T, q, y)) return false; add(y); }
      return true;
    };
    return reach(x) ? { q, list } : null;
  };
  while (sum(r) < total) {
    const lvl = Math.min(60, 10 + sum(r));
    let pick = null, bv = -Infinity; const v0 = rogue && !prio.length ? value(r, lvl) : 0;
    for (const x of T) {
      if ((r[x.key] || 0) >= (target[x.key] || 0)) continue;
      const pth = path(x); if (!pth) continue;
      const v = rogue && !prio.length ? (value(pth.q, Math.min(60, lvl + pth.list.length - 1)) - v0 * (1 + (Math.min(60, lvl + pth.list.length - 1) - lvl) * .03)) / pth.list.length : (prio.includes(x.key) ? 1e4 - 100 * prio.indexOf(x.key) : 0) + mainPts[x.tree] * 10 - x.row - pth.list.length * .1;
      if (v > bv) { bv = v; pick = pth; }
    }
    if (!pick) break;
    for (const x of pick.list) { r[x.key] = (r[x.key] || 0) + 1; out.push({ level: 9 + sum(r), key: x.key, name: x.name, tree: x.tree, rank: r[x.key], max: x.max }); }
  }
  return out;
}
