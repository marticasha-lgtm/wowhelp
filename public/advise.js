// Understands a wish written in Bulgarian or English, and picks published builds that pass the checks.
import * as E from './engine.js';
export const CL = { warrior: 'Warrior', paladin: 'Paladin', hunter: 'Hunter', rogue: 'Rogue', priest: 'Priest', shaman: 'Shaman', mage: 'Mage', warlock: 'Warlock', druid: 'Druid' };
const B = '(?<![a-zа-я])';
const CW = { warrior: 'воин|уориър|уориор|вариър|warr', paladin: 'палад|пали|пала|palad|pala', hunter: 'хънт|хант|ловец|hunt', rogue: 'роуг|роъг|рог|крадец|rogue', priest: 'при+й?ст|пр[ие]ст|свещен|priest', shaman: 'шам[аи]н|шами|sham', mage: 'маг(?![а-я])|магьосн|мейдж|мейч|mage', warlock: 'варлок|уорлок|лок(?![а-я])|warlock|lock(?![a-z])', druid: 'друид|дрюид|druid' };
const SW = { // class: [tree0, tree1, tree2]
  warrior: ['армс|arms', 'фюри|фури|fury', 'прот|prot'], paladin: ['холи|holy', 'прот|prot', 'ретри|retri'], hunter: ['бийст|бм(?![а-я])|beast|bm(?![a-z])', 'маркс|marks', 'сърв|сурв|surv'],
  rogue: ['асас|assas|мютил|mutil', 'комбат|combat', 'сътъл|субтъл|съб|subt'], priest: ['диск|дисц|disc', 'холи|holy', 'шад|shad'], shaman: ['елем|elem', 'енх|енхан|enh', 'ресто|rest'],
  mage: ['аркейн|аркан|arcane', 'файър|фаер|огън|огнен|fire', 'фрост|лед|frost'], warlock: ['афли|affl', 'демон|demon', 'дестр|destr'], druid: ['баланс|бал[ъа]нс|мункин|balance|moonkin', 'ферал|котк|мечк|feral|cat(?![a-z])|bear', 'ресто|rest'] };
export const HEAL = { paladin: [0], priest: [1, 0], shaman: [2], druid: [2] };
export const TANK = { warrior: [2], paladin: [1], druid: [1] };
export const DMG = { warrior: 0, paladin: 2, hunter: 0, rogue: 1, priest: 2, shaman: 1, mage: 2, warlock: 0, druid: 1 };
const has = (t, re) => new RegExp(B + '(?:' + re + ')', 'i').test(t);
const ROLE = t => has(t, 'хил|лекув|heal') ? 'heal' : has(t, 'танк|tank') ? 'tank' : has(t, 'дпс|демидж|дамидж|щети|dps|damage|dmg|бърст|burst') ? 'dps' : null;
const NOT = t => t.replace(new RegExp(B + '(?:не|без|not|no) (?:искам |ще |да |want |to )*[a-zа-я]+', 'gi'), ' ');

export function understand(text, fallback = {}) {
  const t = NOT(' ' + text.toLowerCase().replace(/\s+/g, ' ') + ' ');
  const cls = Object.keys(CW).find(c => has(t, CW[c])) || fallback.cls || 'rogue';
  const parts = t.split(/[,;.!?]| но | а | докато| while | but | после | след това | then /).filter(x => x.trim());
  // "докато" starts a part about levelling; a level part may continue in the next one
  const isLevel = p => has(p, 'лев[еъ]л|лвл|вдиг|кача|качв|ниво|нива|level|lvl');
  const low = parts.findIndex(isLevel), levelText = low < 0 ? '' : parts.slice(low).join(' '), mainText = low < 0 ? t : parts.slice(0, low).join(' ');
  const treeOf = x => SW[cls].findIndex(s => has(x, s));
  let tree = treeOf(mainText); if (tree < 0) tree = treeOf(t);
  const mainRole = ROLE(mainText), levelRole = low >= 0 ? ROLE(levelText) : null;
  if (tree < 0) { const r = mainRole || (low >= 0 && !mainText.trim() ? levelRole : null); tree = r === 'heal' && HEAL[cls] ? HEAL[cls][0] : r === 'tank' && TANK[cls] ? TANK[cls][0] : DMG[cls]; }
  const use = has(t, 'пвп|pvp|арен|arena|бг(?![а-я])|bg(?![a-z])') ? 'pvp' : 'pve';
  const own = HEAL[cls]?.includes(tree) ? 'heal' : TANK[cls]?.includes(tree) && tree !== 1 || (TANK[cls]?.includes(tree) && cls === 'paladin') ? 'tank' : 'dps';
  let side = levelRole && levelRole !== own ? levelRole : mainRole && mainRole !== own ? mainRole : 'none';
  if ((side === 'heal' && !HEAL[cls]) || (side === 'tank' && !TANK[cls]) || side === 'dps') side = side === 'dps' && own !== 'dps' ? 'dps' : 'none';
  return { cls, tree, use, level: low >= 0, side, impossible: (levelRole === 'heal' || mainRole === 'heal') && !HEAL[cls] ? 'heal' : (levelRole === 'tank' || mainRole === 'tank') && !TANK[cls] ? 'tank' : null };
}

export const split = (T, r) => [0, 1, 2].map(i => T.reduce((a, x) => a + (x.tree === i ? r[x.key] || 0 : 0), 0));
export const mainTree = (T, r) => { const s = split(T, r); return s.indexOf(Math.max(...s)); };
export const overlap = (a, b) => { let n = 0; for (const k in a) n += Math.min(a[k], b[k] || 0); return n / Math.max(E.sum(a), E.sum(b)); };
export const kind = b => { if (b.kind) return b.kind; const s = (b.label + ' ' + b.page + ' ' + b.url).toLowerCase(); return /pvp|battleground|arena/.test(b.label.toLowerCase() + b.url) ? 'pvp' : /level(l?)ing|leveling/.test(b.label.toLowerCase() + b.url) ? 'level' : /raid|pve|dungeon|dps|healer|tank/.test(s) ? 'pve' : 'any'; };
const HEALTXT = /heal|mana|spirit|delay|interrupt|critical/i, DMGONLY = /damage/i;

export function rank(T, builds, { tree, use, level, side, tank }, n = 2) {
  const ok = builds.filter(b => E.sum(b.ranks) === 51 && E.legal(T, b.ranks));
  const same = ok.filter(b => mainTree(T, b.ranks) === tree);
  const out = same.map(b => {
    const best = {}; for (const o of same) best[o.site] = Math.max(best[o.site] || 0, overlap(b.ranks, o.ranks));
    const sites = Object.entries(best).filter(([, v]) => v >= .8).map(([s]) => s), k = kind(b), want = level ? 'level' : use;
    const help = side === 'heal' ? T.reduce((a, x) => a + (HEALTXT.test(x.desc[0]) && !DMGONLY.test(x.desc[0]) ? b.ranks[x.key] || 0 : 0), 0) / 15 : 0;
    return { ...b, kind: k, sites, score: sites.length * 1 + Object.values(best).reduce((a, v) => a + v, 0) * .5 + (k === want ? 2.5 : k === use ? 1 : k === 'any' ? .5 : k === 'pvp' ? -2 : 0) + help + (b.pref || 0) + (b.tank == null ? 0 : b.tank === !!tank ? 4 : -4) };
  }).sort((a, b) => b.score - a.score);
  const pick = []; for (const b of out) if (pick.length < n && pick.every(p => overlap(p.ranks, b.ranks) < .9)) pick.push(b);
  return pick;
}
export function check(T, b) {
  const c = [[true, 'Точките са позволени в сегашното дърво (51 от 51).']];
  if (b.note) c.push([null, b.note]); else c.push(b.sites.length >= 2 ? [true, `${b.sites.length} сайта имат почти същия билд: ${b.sites.join(', ')}.`] : [false, 'Само един сайт го предлага. Няма второ потвърждение.']);
  for (const x of T) if (b.ranks[x.key] && /may not cast healing|cannot cast healing/i.test(x.desc.at(-1))) c.push([null, `В ${x.name} не можеш да лекуваш. Излез от формата, когато лекуваш.`]);
  return c;
}
export function advise(T, builds, p) {
  if (p.use === 'pvp') builds = builds.filter(b => !b.note || b.kind === 'pvp'); // raid-only builds are skipped for PvP
  const out = []; const add = (title, why, q) => rank(T, builds, q, 1).forEach(b => out.push({ ...b, title, why, checks: check(T, b) }));
  const level = builds.filter(b => !b.note || b.kind === 'level'), hasLevel = rank(T, level, { ...p, level: true }, 1).length; // raid builds only when there is nothing else
  if (p.level) (hasLevel ? (t, w, q) => rank(T, level, q, 1).forEach(b => out.push({ ...b, title: t, why: w, checks: check(T, b) })) : add)(p.side === 'heal' ? 'Вдигане на нива с лекуване в дънжъни' : 'Вдигане на нива', 'Вдигаш по реда до 60.', { ...p, level: true });
  if (p.side === 'heal' && HEAL[p.cls]) { const r = HEAL[p.cls].filter(t => t !== p.tree).flatMap(t => rank(T, builds, { ...p, tree: t, use: 'pve', level: false, side: 'heal' }, 1)).sort((a, b) => b.score - a.score)[0]; if (r) out.push({ ...r, title: 'Втори билд за лекуване', why: 'От ниво 40 има двойна специализация. Дотогава лекуваш с първия билд.', checks: check(T, r) }); }
  if (p.side === 'tank' && TANK[p.cls]) add('Билд за танк', 'От ниво 40 може да е втората ти специализация.', { ...p, tree: TANK[p.cls][0], tank: true, level: false, side: 'none', use: 'pve' });
  if (p.side === 'dps') add('Билд за демидж', 'От ниво 40 може да е втората ти специализация.', { ...p, tree: DMG[p.cls], level: p.level, side: 'none', use: p.use });
  add(p.use === 'pvp' ? 'На 60 за PvP' : 'На 60 за дънжъни и рейдове', 'Основният ти билд на ниво 60.', { ...p, level: false, side: 'none' });
  const seen = new Set(); return out.filter(b => { const k = JSON.stringify(Object.entries(b.ranks).sort()); return !seen.has(k) && seen.add(k); });
}

export function byTrees(T, builds, p) {
  const ok = builds.filter(b => E.sum(b.ranks) === 51 && E.legal(T, b.ranks));
  const pick2 = ti => {
    const scored = rank(T, ok, { ...p, tree: ti }, 6);
    const same = ok.filter(b => mainTree(T, b.ranks) === ti).map(b => ({ ...b, kind: kind(b), sites: [b.site], score: (b.dps ? b.dps / 1000 : 0) + (b.pref || 0) }));
    const pool = [...scored, ...same];
    const out = [], seen = new Set();
    for (const b of pool) {
      const k = JSON.stringify(Object.entries(b.ranks).sort());
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ ...b, title: b.label || `${b.site}`, checks: check(T, b) });
      if (out.length >= 2) break;
    }
    return out;
  };
  const groups = [0, 1, 2].map(ti => ({ tree: ti, list: pick2(ti) }));
  // Pick the #1 overall recommended build across all 3 trees
  const all = groups.flatMap(g => g.list.map(b => ({ ...b, _tree: g.tree })));
  const want = p.level ? 'level' : p.use;
  const best = [...all].sort((a, b) => {
    const am = (a.kind === want ? 10 : 0) + (a._tree === p.tree ? 3 : 0) + (a.dps ? a.dps / 200 : 0) + (a.score || 0);
    const bm = (b.kind === want ? 10 : 0) + (b._tree === p.tree ? 3 : 0) + (b.dps ? b.dps / 200 : 0) + (b.score || 0);
    return bm - am;
  })[0] || null;
  return { best, groups };
}
