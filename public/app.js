import { WEB, LINKS, HOWWEB, OFFLINE, STOPPED, NODATA, READING, iconSrc, iconAlt } from './env.js';
import * as E from './engine.js';
import * as A from './advise.js';
import { setup, toCode, fromCode } from './more.js';
const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const COLOR = { warrior: '#c69b6d', paladin: '#f48cba', hunter: '#aad372', rogue: '#fff468', priest: '#ffffff', shaman: '#4da3ff', mage: '#3fc7eb', warlock: '#8788ee', druid: '#ff7c0a' };
const BG_ART = id => `https://wow.zamimg.com/images/wow/talents/backgrounds/classic/${id}.jpg`;
const BLANK = { name: '', cls: 'rogue', race: 'Undead', lvl: 60, goal: 'burst12', wish: '', tree: 2, use: 'pve', side: 'none', level: false, variant: '', solo: false, secs: 180, cap: true };
const fresh = (o = {}) => ({ ...BLANK, ...o, st: { ...E.DEF, ...o.st }, ranks: o.ranks || {}, order: o.order || {}, gear: o.gear || {}, names: o.names || {}, heal: { hp: 300, crit: 10, mana: 5500, mp5: 45, ...o.heal } });
let saved = {}; try { saved = JSON.parse(localStorage.planner3 || 'null') || { heroes: [{ ...JSON.parse(localStorage.planner2 || '{}'), name: 'Моят герой' }] }; } catch {}
const heroes = (Array.isArray(saved.heroes) && saved.heroes.length ? saved.heroes : [{ name: 'Моят герой' }]).map(fresh);
let cur = Math.min(Math.max(0, saved.cur | 0), heroes.length - 1), S = heroes[cur], view = saved.view || 'talents', tab = saved.tab || 'sim';
let D = null, T = [], R = {}, O = [], P = [], BL = null, gen = null, worker = null, job = 0, findId = 0, changes = [], onKey = null, notice = '', seq = 0;
const TOUCH = matchMedia('(pointer:coarse)').matches; let minus = false, cmpOn = false;
const save = () => { if (D) { S.ranks[S.cls] = R; S.order[S.cls] = O; } try { localStorage.planner3 = JSON.stringify({ heroes, cur, view, tab }); } catch {} };
const rogue = () => S.cls === 'rogue', F = n => Math.round(n).toLocaleString('bg-BG'), prof = () => ({ cls: S.cls, tree: S.tree, use: S.use, side: S.side, level: S.level });
const opt = (s, l, v) => { s.replaceChildren(...l.map(([a, b]) => { const o = el('option', '', b); o.value = a; return o; })); s.value = v; };
const icon = x => { const im = el('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = iconSrc(x); im.onerror = () => { const a = iconAlt(x); if (a && im.src !== a) im.src = a; else im.replaceWith(x.name.split(' ').map(w => w[0]).join('').slice(0, 3)); }; return im; };
const clsIcon = c => icon({ icon: 'classicon_' + c, name: A.CL[c] });
const link = (u, t) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };

const X = setup({ get S() { return S; }, get D() { return D; }, get T() { return T; }, get R() { return R; }, get BL() { return BL; }, pane: () => pane(), save: () => save(), toTab: t => { setView(t === 'dmg' ? 'sim' : t === 'spells' || t === 'macros' || t === 'race' ? 'kit' : t === 'chg' || t === 'src' || t === 'how' ? 'info' : t, t); },
  apply: r => { onKey = null; notice = ''; X.clear(); R = r; O = []; run({ ...r }); },
  async readBuilds() { const cls = S.cls, r = await (await fetch('/api/builds/' + cls)).json(); if (cls === S.cls) BL = r; } });
function bar() {
  const hs = el('select'); hs.setAttribute('aria-label', 'Моите герои');
  heroes.forEach((h, i) => { const o = el('option', '', `${h.name || 'Герой'} (${A.CL[h.cls]} ${h.lvl})`); o.value = i; hs.append(o); });
  hs.value = cur; hs.onchange = () => go(+hs.value);
  const add = el('button', '', '+'); add.title = 'Нов герой'; add.onclick = () => { save(); heroes.push(fresh({ name: 'Герой ' + (heroes.length + 1), lvl: 10, heal: { hp: 0, crit: 5 } })); go(heroes.length - 1); };
  const ren = el('button', '', '✎'); ren.title = 'Преименувай героя'; ren.onclick = () => { const v = prompt('Име на героя:', S.name); if (v != null && v.trim()) { S.name = v.trim().slice(0, 24); save(); bar(); } };
  const del = el('button', '', '✕'); del.title = 'Изтрий героя'; del.disabled = heroes.length < 2; del.onclick = () => { if (!confirm(`Да изтрия ли „${S.name}“ и билдовете му?`)) return; heroes.splice(cur, 1); D = null; go(Math.max(0, cur - 1)); };
  $('heroes').replaceChildren(hs, add, ren, del);
  $('classes').replaceChildren(...Object.entries(A.CL).map(([c, n]) => { const e = el('button', c === S.cls ? 'on' : ''); e.style.setProperty('--h', COLOR[c]); e.append(clsIcon(c), el('span', '', n)); e.setAttribute('aria-pressed', c === S.cls); e.onclick = () => { if (c !== S.cls) { $('cls').value = c; $('cls').onchange({ target: $('cls') }); } }; return e; }));
  const chips = [
    ['Вдигам нива', () => ({ level: true, use: 'pve', side: 'none', tree: A.DMG[S.cls] }), S.level && S.use === 'pve'],
    ['Рейд DPS', () => ({ level: false, use: 'pve', side: 'none', tree: A.DMG[S.cls] }), !S.level && S.use === 'pve' && !A.HEAL[S.cls]?.includes(S.tree) && !(A.TANK[S.cls]?.includes(S.tree) && S.side === 'tank')],
    ...(A.HEAL[S.cls] ? [['Хийлър', () => ({ level: false, use: 'pve', side: 'none', tree: A.HEAL[S.cls][0] }), !S.level && S.use === 'pve' && A.HEAL[S.cls].includes(S.tree)]] : []),
    ...(A.TANK[S.cls] ? [['Танк', () => ({ level: false, use: 'pve', side: 'tank', tree: A.TANK[S.cls][0] }), !S.level && S.use === 'pve' && (S.side === 'tank' || A.TANK[S.cls].includes(S.tree))]] : []),
    ['PvP', () => ({ level: false, use: 'pvp', side: 'none' }), S.use === 'pvp']
  ];
  $('chips').replaceChildren(...chips.map(([t, fn, on]) => {
    const e = el('button', on ? 'on' : '', t);
    e.onclick = () => { Object.assign(S, fn()); $('tree').value = S.tree; $('use').value = S.use; $('side').value = S.side; $('level').checked = S.level; bar(); refind(); find(); };
    return e;
  }));
}
async function go(i) { save(); cur = i; S = heroes[i]; $('lvl').value = S.lvl; $('wish').value = S.wish; await loadClass(); }
async function loadClass() {
  stop(); findId++; const id = ++seq, want = S.cls; D = null; let r; try { r = await fetch('/api/data/' + want); } catch { r = { ok: false }; } if (id !== seq) return;
  if (!r.ok) { T = []; const b = el('button', '', 'Опитай пак'); b.onclick = loadClass; $('trees').replaceChildren(el('p', '', NODATA), b); $('path').replaceChildren(); $('props').replaceChildren(); $('pane').replaceChildren(); return; }
  const d = await r.json(); if (id !== seq) return; D = d; T = E.flat(D); gen = D.generated; notice = '';
  const keys = new Set(T.map(x => x.key)); R = Object.fromEntries(Object.entries(S.ranks[want] || {}).filter(([k, v]) => keys.has(k) && v > 0)); O = S.order[want] || [];
  if (!E.legal(T, R)) { R = {}; O = []; notice = 'Дървото се промени и старият ти билд вече не е валиден. Избери нов.'; }
  if (O.some(o => !keys.has(o.key) || o.rank > T.find(x => x.key === o.key).max)) O = [];
  const races = ['Horde', 'Alliance'].flatMap(f => (D.racials?.[f] || []).filter(x => x.classes.includes(A.CL[want])).map(x => [x.race, x.race]));
  if (!races.some(x => x[0] === S.race)) S.race = races[0]?.[0] || ''; opt($('race'), races, S.race); S.st.race = S.race;
  opt($('tree'), D.talents.trees.map((t, i) => [i, t.name]), S.tree);
  const sides = [['none', 'Нищо друго']]; if (A.HEAL[want]) sides.push(['heal', 'Лекувам в дънжъни']); if (A.TANK[want]) sides.push(['tank', 'Танкувам в дънжъни']); sides.push(['dps', 'Правя демидж']);
  if (!sides.some(s => s[0] === S.side)) S.side = 'none'; opt($('side'), sides, S.side); $('use').value = S.use; $('level').checked = S.level; $('cls').value = want;
  document.documentElement.style.setProperty('--cls', COLOR[want]);
  if (!rogue() && tab === 'dmg') tab = 'sim';
  const hl = $('nav-heal'); if (hl) hl.hidden = !A.HEAL[want];
  if (!A.HEAL[want] && view === 'heal') { view = 'talents'; tab = 'sim'; }
  P = []; BL = null; onKey = null; bar(); X.load(); draw(); props(); find();
}
async function find() {
  if (!D) return; const id = ++findId, cls = S.cls; $('props').replaceChildren(el('p', 'mut', READING), el('progress'));
  try { const r = await (await fetch('/api/builds/' + cls)).json(); if (id !== findId || cls !== S.cls) return; BL = r; } catch { if (id === findId) $('props').replaceChildren(el('p', '', OFFLINE)); return; }
  P = A.byTrees(T, BL.builds, prof()); props(); pane();
}
const sameR = r => E.sum(r) === E.sum(R) && Object.keys(r).every(k => r[k] === R[k]);
const KIND_BG = { pvp: 'PvP', level: 'Вдигане на нива', pve: 'PvE / Рейд', any: 'Универсален' };
function props() {
  const list = [];
  const bestKey = P?.best ? JSON.stringify(Object.entries(P.best.ranks).sort()) : '';
  const mkCard = b => {
    const isBest = bestKey && JSON.stringify(Object.entries(b.ranks).sort()) === bestKey;
    const active = sameR(b.ranks);
    const d = el('div', 'prop' + (active ? ' on' : '') + (isBest ? ' bestpick' : ''));
    const top = el('div', 'row');
    if (isBest) top.append(el('span', 'badge gold', '★ Препоръчан №1'));
    top.append(el('span', 'badge', KIND_BG[b.kind] || 'PvE'));
    if (b.dps) top.append(el('span', 'badge dps', `${F(b.dps)} DPS`));
    d.append(top, el('h3', '', b.title), el('div', 'pts', A.split(T, b.ranks).join(' / ')));
    if (b.note) d.append(el('p', '', b.note));
    const row = el('div', 'row'), bt = el('button', isBest && !active ? 'primary' : '', active ? 'Сложен ✓' : 'Сложи');
    bt.onclick = () => { onKey = b; S.tree = A.mainTree(T, b.ranks); $('tree').value = S.tree; X.clear(); run({ ...b.ranks }, b.order || []); };
    row.append(bt);
    if (E.sum(R) && !active) { const df = el('button', '', 'Разлики'); df.onclick = () => X.diff(b.title, b.ranks); row.append(df); }
    row.append(b.url ? link(b.url, b.site) : el('span', 'mut', b.site));
    d.append(row);
    return d;
  };
  const grid = el('div', 'props3');
  if (P?.groups?.length && D) {
    for (const g of P.groups) {
      const tr = D.talents.trees[g.tree], wrap = el('div', 'tgroup'), hd = el('div', 'tgroup-hd');
      hd.append(icon(tr), el('h3', '', tr.name), el('small', '', `${g.list.length} билда`));
      wrap.append(hd, ...g.list.map(mkCard));
      grid.append(wrap);
    }
    list.push(grid);
  } else if (!BL) {
    list.push(el('p', 'mut', 'Зареждам препоръчаните билдове…'));
  }
  const extra = el('div', 'prop-extra');
  if (rogue()) {
    const d = el('div', 'prop'); d.append(el('h3', '', 'Сметнат бърст билд за Rogue'), el('p', '', 'Търси най-много демидж за кратък бой (4–12 сек).'));
    const s = el('select'); opt(s, Object.entries(E.GOALS).map(([k, g]) => [k, g.name]), S.goal); s.setAttribute('aria-label', 'Цел'); s.onchange = () => { S.goal = s.value; save(); pane(); };
    const cl = el('label', 'ck'), cb = el('input'); cb.type = 'checkbox'; cb.checked = S.cap !== false; cb.onchange = () => { S.cap = cb.checked; save(); }; cl.append(cb, 'С последния талант (7-ми ред)');
    const row = el('div', 'row'), bt = el('button', '', 'Сметни'), pr = el('progress'); bt.id = 'calc'; bt.onclick = () => { onKey = null; run(null); }; pr.id = 'pbar'; pr.hidden = true; row.append(s, bt, pr); d.append(cl, row); extra.append(d);
  }
  if (LINKS) { const d = el('div', 'prop'), u = el('p'); d.append(el('h3', '', 'Още билдове от други сайтове'), el('p', '', 'Ако сайтът дава код, сложи го с „Сложи код“ горе.')); for (const [n, h] of LINKS(S.cls)) u.append(link(h, n), ' '); d.append(u); extra.append(d); }
  if (extra.childNodes.length) list.push(extra);
  $('props').replaceChildren(...list);
  if (D) banner(A.split(T, R));
}
function draw() {
  if (!D) return; const f = document.activeElement?.dataset?.k, w = []; if (notice) w.push(notice);
  if (rogue()) {
    const u = E.unknownRogue(D, E.KNOWN_ROGUE); if (u.length) w.push('Нови таланти, които още не влизат в сметките: ' + u.join(', ') + '.');
    const b = E.build(D, T, Object.fromEntries(T.map(x => [x.key, x.max])), S.st, 60); if (b.warn.size) w.push('Текстът на тези се промени и числата им не се четат: ' + [...b.warn].join(', ') + '. Сметките са непълни.');
  }
  $('warn').hidden = !w.length; $('warn').textContent = w.join(' ');
  const sp = A.split(T, R), spent = E.sum(R), left = 51 - spent;
  const sEl = $('sum'); sEl.replaceChildren();
  const s1 = el('b', '', sp.join(' / ')), s2 = el('span', '', 'Остават точки: '), s2b = el('b', '', String(left)), s3 = el('span', '', 'Нужно ниво: '), s3b = el('b', '', String(spent ? spent + 9 : 10));
  s2.append(s2b); s3.append(s3b); sEl.append(s1, s2, s3);
  banner(sp);
  $('trees').classList.toggle('cmp-on', cmpOn);
  $('clegend').hidden = !cmpOn;
  const nx = O.find(o => o.level === S.lvl), NS = 'http://www.w3.org/2000/svg';
  const C_MAP = { new: ['N', 'Нов във Forever'], changed: ['C', 'Променен спрямо Classic'], moved: ['M', 'Преместен спрямо Classic'] };
  $('trees').replaceChildren(...D.talents.trees.map((t, ti) => {
    const box = el('div', 'tree'), hd = el('div', 'th'), tb = el('div', 'tbody'), hn = el('div'), zero = el('button', 'zero', '↺');
    const first = [1, 2, 3, 4, 5, 6].find(r => sp[ti] < r * 5);
    hd.style.setProperty('--fill', Math.min(100, Math.round(sp[ti] / 31 * 100)) + '%');
    if (t.bg) tb.style.backgroundImage = `url('${BG_ART(t.bg)}')`;
    zero.title = 'Изчисти ' + t.name; zero.setAttribute('aria-label', zero.title); zero.disabled = !sp[ti]; zero.onclick = () => { for (const x of T) if (x.tree === ti) delete R[x.key]; notice = ''; touched(); };
    hn.append(el('h3', '', t.name), el('small', '', first ? `следващ ред на ${first * 5}` : 'всички редове са отворени'));
    hd.append(icon(t), hn, el('b', sp[ti] ? 'has' : '', `${sp[ti]} / 51`), zero);
    box.append(hd);
    const gw = el('div', 'gw'), g = el('div', 'grid');
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 248 476');
    for (const x of T.filter(x => x.tree === ti)) {
      if (x.reqKey) {
        const q = T.find(y => y.key === x.reqKey), l = document.createElementNS(NS, 'polyline'), Xc = c => c * 62 - 31, Yc = r => r * 68 - 34, on = (R[q.key] || 0) === q.max, side = q.row === x.row ? Math.sign(x.col - q.col) : 0, ex = Xc(x.col) - side * 24, ey = Yc(x.row) - (side ? 0 : 24), p = document.createElementNS(NS, 'polygon');
        l.setAttribute('points', `${Xc(q.col)},${Yc(q.row)} ${Xc(x.col)},${Yc(q.row)} ${ex - side * 7},${ey - (side ? 0 : 7)}`);
        p.setAttribute('points', side ? `${ex},${ey} ${ex - side * 8},${ey - 5} ${ex - side * 8},${ey + 5}` : `${ex},${ey} ${ex - 5},${ey - 8} ${ex + 5},${ey - 8}`); p.setAttribute('fill', on ? '#ffd100' : '#7a7a7a'); svg.append(p);
        for (const [a, v] of [['fill', 'none'], ['stroke', on ? '#ffd100' : '#7a7a7a'], ['stroke-width', '2.5']]) l.setAttribute(a, v); svg.append(l);
      }
      const n = R[x.key] || 0, cs = x.classic?.status, cm = C_MAP[cs];
      const b = el('button', 'tal ' + (n === x.max ? 'full' : n ? 'some' : E.canAdd(T, R, x) ? 'can' : 'off') + (nx?.key === x.key ? ' nx' : '') + (!cm ? ' csame' : ''));
      b.dataset.k = x.key; b.style.gridRow = x.row; b.style.gridColumn = x.col; b.setAttribute('aria-label', `${x.name} ${n}/${x.max}`);
      b.append(icon(x), el('b', '', `${n}/${x.max}`));
      if (cmpOn && cm) b.append(el('span', 'cbadge ' + cs, cm[0]));
      const add = () => { if (E.canAdd(T, R, x)) { R[x.key] = n + 1; touched(); } }, rem = () => { if (E.canRemove(T, R, x)) { R[x.key] = n - 1; if (!R[x.key]) delete R[x.key]; touched(); } };
      b.onclick = e => e.shiftKey || minus ? rem() : add(); b.oncontextmenu = e => { e.preventDefault(); rem(); }; b.onkeydown = e => { if (e.key === '-' || e.key === 'Delete') rem(); };
      const cNote = cmpOn && cm ? `\n\n[${cm[1]}]${x.classic?.text ? '\nВ Classic: ' + x.classic.text : ''}` : '';
      b.onmouseenter = b.onfocus = () => tip(b, `${x.name} (${n}/${x.max})\n${n ? x.desc[n - 1] : x.desc[0]}${n && n < x.max ? '\n\nСледващ ранг:\n' + x.desc[n] : ''}${x.req ? '\n\nИзисква: ' + x.req : ''}${cNote}\n\n${TOUCH ? 'Докосване вдига. За махане включи „Махай точки“.' : 'Ляв бутон вдига, десен маха.'}`);
      b.onmouseleave = b.onblur = () => $('tip').hidden = true; g.append(b);
    }
    for (let r = 1; r < 7; r++) { const m = el('span', 'gate g' + r + (sp[ti] >= r * 5 ? ' met' : ''), r === first ? `${sp[ti]}/${r * 5}` : String(r * 5)); m.setAttribute('aria-hidden', 'true'); gw.append(m); }
    gw.append(svg, g); tb.append(gw); box.append(tb); return box;
  }));
  $('next').textContent = S.lvl < 10 ? 'Талантите започват от ниво 10' : nx ? `Ниво ${S.lvl}: вдигни ${nx.name} (${nx.rank}/${nx.max})` : 'Ред на вдигане по нива (10–60)';
  $('path').replaceChildren(...(O.length ? O.map(o => {
    const x = T.find(y => y.key === o.key), b = el('button', 'st ' + (o.level < S.lvl ? 'done' : o.level === S.lvl ? 'now done' : 'todo'), String(o.level)), s = el('span'); s.append(icon(x)); b.append(s, `${o.rank}/${o.max}`); b.setAttribute('aria-label', `Ниво ${o.level}: ${o.name} ${o.rank}/${o.max}`);
    b.onclick = () => { S.lvl = o.level; $('lvl').value = S.lvl; draw(); }; b.onmouseenter = b.onfocus = () => tip(b, `Ниво ${o.level}: ${o.name} ${o.rank}/${o.max}\n${x.desc[o.rank - 1]}`); b.onmouseleave = b.onblur = () => $('tip').hidden = true; return b;
  }) : [el('p', 'mut', 'Избери препоръчан билд долу или сложи точки и натисни „Подреди по нива“.')]));
  const now = $('path').querySelector('.now'); if (now) $('path').scrollLeft = now.offsetLeft - $('path').offsetLeft - $('path').clientWidth / 2;
  $('order').disabled = $('copy').disabled = !E.sum(R); $('share').disabled = !D; filterTalents(); pane(); save(); if (f) document.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus();
}
function filterTalents() {
  const q = ($('tsearch')?.value || '').trim().toLowerCase();
  for (const b of document.querySelectorAll('#trees .tal')) {
    if (!q) { b.classList.remove('hit', 'dim'); continue; }
    const x = T.find(y => y.key === b.dataset.k);
    const ok = x && (x.name.toLowerCase().includes(q) || x.desc.some(d => d.toLowerCase().includes(q)));
    b.classList.toggle('hit', !!ok); b.classList.toggle('dim', !ok);
  }
}
function banner(sp) {
  const b = $('banner'), n = E.sum(R), left = 51 - n, mainIdx = n ? A.mainTree(T, R) : S.tree, mainTr = D.talents.trees[mainIdx] || D.talents.trees[0];
  if (mainTr?.bg) b.style.backgroundImage = `url('${BG_ART(mainTr.bg)}')`;
  const emb = el('span', 'emblem'); emb.append(clsIcon(S.cls));
  const txt = el('div', 'bt'), bars = el('div', 'bb'); b.dataset.c = S.cls;
  txt.append(el('h2', '', A.CL[S.cls]), el('p', '', n ? `${mainTr?.name || ''} (${sp.join(' / ')}) · ${left ? `Остават ${left} точки` : 'Пълен билд 51/51'} · Нужно ниво ${n + 9}` : 'Избери готов препоръчан билд или кликни върху талантите долу.'));
  const pills = el('div', 'bpills');
  if (P?.best) {
    const p1 = el('button', 'bpill');
    p1.append('★ Препоръчан №1: ' + P.best.title + ' ', el('em', '', sameR(P.best.ranks) ? '(сложен)' : '· Сложи ›'));
    p1.onclick = () => { onKey = P.best; S.tree = A.mainTree(T, P.best.ranks); $('tree').value = S.tree; X.clear(); run({ ...P.best.ranks }, P.best.order || []); };
    pills.append(p1);
  }
  const pAll = el('button', 'bpill'); pAll.append('6 готови билда (по 2 от дърво) ', el('em', '', '▾'));
  pAll.onclick = () => $('builds-sec')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  pills.append(pAll);
  const pSim = el('button', 'bpill'); pSim.append('Симулатор на DPS ', el('em', '', '›'));
  pSim.onclick = () => setView('sim');
  pills.append(pSim);
  txt.append(pills);
  D.talents.trees.forEach((t, i) => { const r = el('div', 'br'), k = el('span', 'bk'), f = el('i'); f.style.width = Math.min(100, sp[i] / 51 * 100) + '%'; k.append(f); r.append(icon(t), k, el('b', '', String(sp[i]))); r.title = t.name; bars.append(r); });
  b.replaceChildren(emb, txt, bars);
}
function tip(b, t) { const e = $('tip'), [h, ...rest] = t.split('\n'); e.replaceChildren(el('b', '', h), rest.join('\n')); e.hidden = false; const q = b.getBoundingClientRect(); e.style.left = Math.max(8, q.right + 330 > innerWidth ? q.left - 322 : q.right + 14) + 'px'; e.style.top = Math.max(8, Math.min(innerHeight - e.offsetHeight - 8, q.top)) + 'px'; }
function touched() { stop(); X.clear(); O = []; onKey = null; $('tip').hidden = true; draw(); props(); }
function table(h, rows) { const t = el('table'), r = el('tr'); h.forEach((x, i) => r.append(el('th', i ? 'n' : '', x))); t.append(r); for (const q of rows) { const tr = el('tr'); q.forEach((x, i) => { const td = el('td', i ? 'n' : ''); td.append(x); tr.append(td); }); t.append(tr); } return t; }
const ST = [['ap', 'Attack Power'], ['crit', 'Крит % без таланти'], ['armor', 'Броня на целта'], ['mhMin', 'Дясна мин.'], ['mhMax', 'Дясна макс.'], ['mhSpeed', 'Дясна скорост'], ['mhDagger', 'Дясна е кама'], ['ohMin', 'Лява мин.'], ['ohMax', 'Лява макс.'], ['ohSpeed', 'Лява скорост'], ['ohDagger', 'Лява е кама']];
function gear() {
  const box = el('div', 'fields');
  for (const [k, n] of ST) {
    const c = typeof E.DEF[k] === 'boolean', l = el('label', c ? 'ck' : '', n), i = el('input'); i.type = c ? 'checkbox' : 'number'; if (c) i.checked = S.st[k]; else { i.value = S.st[k]; i.step = 'any'; i.min = k.endsWith('Speed') ? .5 : 0; }
    i.onchange = () => { if (c) S.st[k] = i.checked; else { const v = Number(i.value); if (i.value === '' || !Number.isFinite(v) || v < Number(i.min)) { i.value = S.st[k]; return; } S.st[k] = v; } draw(); }; l.append(i); box.append(l);
  }
  return box;
}
const HOW = [['1. Взима истинските таланти', 'При пускане, и на всеки 6 часа докато работи, тегли всичките 9 класа от talentsforever.com. Те четат файловете на играта и добавят поправките на Blizzard. Счупени данни се отказват и остава старото копие.'], ['2. Разбира желанието ти', 'Търси ясни думи: клас, дърво, хил, танк, PvP, вдигане на нива. Това не е изкуствен интелект. Показва какво е разбрала в полетата и можеш да ги смениш.'], ['3. Събира билдове', 'Чете билдове от 7 сайта, най-много веднъж на ден за клас. Чете и кодове, и обикновен текст.'], ['4. Отхвърля невалидните', 'Всеки билд се пробва в сегашното дърво: точки, редове, изисквания. Ако Blizzard е сменила нещо и билдът вече не става, той отпада.'], ['5. Сравнява сайтовете', 'Гледа колко сайта дават почти същия билд (поне 80% еднакви точки). Два сайта може да са взели билда един от друг, така че това е добър знак, но не доказателство.'], ['6. Подрежда по нива', 'Ако сайтът дава ред, ползва него. Иначе слага първо основното дърво. При сметнат билд за Rogue първо идва това, което дава най-много демидж на точка. Всяка стъпка е позволена в играта.'], ['7. Смята демидж за всички класове', 'Ползва WoWSims Forever, безплатен симулатор с отворен код. Той работи на твоя компютър и играе хиляди боеве: умения, крит, пропуски, броня, мана и домашни любимци. Нова версия се търси веднъж на ден. Файлът се сравнява с контролната сума от GitHub и всеки стил се пробва, преди да се ползва. Ако новата версия не мине, остава старата.'], ['8. Пази от грешни таланти', 'Преди всяка сметка сравнява талантите на симулатора с тези в дървото. Ако се различават, спира и ти казва.'], ['9. Намира най-силния билд', 'Пуска всеки събран билд с едно и също снаряжение и ги подрежда. „Подобри билда“ мести точки една по една и пази само разлики, по-големи от случайната грешка.'], ['10. Смята лекуването', 'Взима числата от текста на умението, а помощта от Healing Power от файловете на играта. После добавя крита и талантите, чийто текст разбира. Другите изброява като несметнати. Не играе цял бой.'], ['11. Бърст на Rogue', 'Отделна собствена сметка за кратък бой. Приема, че всичко уцелва и че Eviscerate взима 3% от Attack Power на точка. Това не е потвърдено. За дълъг бой гледай симулатора.'], ['Какво не знае', 'Симулаторът е само за ниво 60 и не смята PvP. Под 60 помагат редът на талантите, уменията и лекуването за твоето ниво. Редът на бутоните и началното снаряжение са избрани от авторите на симулатора. Билд, който иска друг ред на бутоните, може да излезе по-слаб, отколкото е. Програмата не чете героя ти от играта.']];
function setView(v, sub) {
  view = v;
  if (sub) tab = sub;
  else if (v === 'sim') tab = (rogue() && tab === 'dmg') ? 'dmg' : 'sim';
  else if (v === 'gear') tab = 'gear';
  else if (v === 'heal') tab = 'heal';
  else if (v === 'kit') tab = ['spells', 'macros', 'race'].includes(tab) ? tab : 'spells';
  else if (v === 'info') tab = ['chg', 'src', 'how'].includes(tab) ? tab : 'chg';
  pane(); save();
}
function pane() {
  for (const b of document.querySelectorAll('#mainnav button')) b.classList.toggle('on', b.dataset.v === view);
  $('view-talents').hidden = view !== 'talents';
  $('more').hidden = view === 'talents';
  if (view === 'talents' || !D) return;
  const subs = view === 'sim' && rogue() ? [['sim', 'WoWSims Симулатор'], ['dmg', 'Бърст на Rogue']]
    : view === 'kit' ? [['spells', 'Умения и треньор'], ['macros', 'Макроси'], ['race', 'Расови умения']]
    : view === 'info' ? [['chg', 'Промени от Blizzard'], ['src', 'Източници и билдове'], ['how', 'Как смята']] : null;
  const stEl = $('subtabs');
  if (subs) {
    stEl.hidden = false;
    stEl.replaceChildren(...subs.map(([k, lbl]) => { const b = el('button', tab === k ? 'on' : '', lbl); b.onclick = () => { tab = k; pane(); save(); }; return b; }));
  } else stEl.hidden = true;
  const p = $('pane');
  if (X[tab]) return X[tab](p);
  if (tab === 'dmg') {
    const B = E.build(D, T, R, S.st, 60), q = E.simulate(B, E.GOALS[S.goal], 250);
    return p.replaceChildren(gear(), el('h3', '', `${E.GOALS[S.goal].name}: ${F(q.dmg)} демидж средно на ниво 60`), el('p', 'mut', `Броня ${F(B.armor)}, през нея минава ${(B.k * 100).toFixed(1)}%. ${/^Orc/.test(S.race) ? 'Blood Fury е включен.' : 'Расата не променя тази сметка.'}`),
      table(['Бутон', 'Секунда', 'Демидж'], q.log.map(e => [(e.cb ? 'Cold Blood + ' : '') + e.n + (e.cp ? ` (${e.cp.toFixed(1)} точки)` : ''), String(e.t), e.d ? F(e.d) : ''])), el('h3', '', 'Всяко умение след броня'), table(['Умение', 'Удар', 'Крит', 'Шанс за крит'], Object.entries(B.H).map(([k, h]) => [E.LABEL[k] + (k === 'ev' ? ' (5 точки)' : ''), F(h.hit), F(h.critHit), F(h.crit * 100) + '%'])));
  }
  if (tab === 'race') { const x = ['Horde', 'Alliance'].flatMap(f => D.racials?.[f] || []).find(x => x.race === S.race); return p.replaceChildren(...(x ? x.abilities.flatMap(a => [el('h3', '', a[0]), el('p', '', a[1])]) : [el('p', '', 'Няма данни за тази раса.')])); }
  if (tab === 'src' && WEB) {
    const bl = BL?.builds || []; return p.replaceChildren(el('p', '', 'Таланти и умения: talentsforever.com. Симулатор и основни билдове: WoWSims Forever. Има и билдове, сметнати тук със същия симулатор, и билдове от други сайтове.'), ...(bl.length ? [table(['Билд', 'Точки', 'Демидж в секунда'], bl.map(b => [b.url ? link(b.url, b.site + ': ' + b.label) : b.site + ': ' + b.label, A.split(T, b.ranks).join(' / '), b.dps ? F(b.dps) : '']))] : [el('p', '', 'Натисни „Намери билд“, за да видиш билдовете.')]));
  }
  if (tab === 'src') {
    if (!BL) return p.replaceChildren(el('p', '', 'Натисни „Намери билд“, за да прочета сайтовете.')); const c = {}; for (const b of BL.builds) c[b.site] = (c[b.site] || 0) + 1;
    const bt = el('button', '', 'Прочети сайтовете пак'); bt.onclick = async () => { bt.disabled = true; bt.textContent = 'Чета…'; const cls = S.cls; try { const r = await (await fetch('/api/builds/' + cls, { method: 'POST', headers: { 'x-planner': '1' } })).json(); if (cls === S.cls) { BL = r; P = A.byTrees(T, BL.builds, prof()); props(); } } catch {} pane(); };
    return p.replaceChildren(el('p', '', `Прочетени ${BL.pages || 0} страници на ${BL.when ? new Date(BL.when).toLocaleString('bg-BG') : '?'}. ${BL.builds.length} билда минаха, ${BL.rejected || 0} не отговарят на сегашното дърво или не бяха разчетени.`), table(['Сайт', 'Билдове'], Object.entries(c).sort((a, b) => b[1] - a[1]).map(([s, n]) => [link('https://' + s, s), String(n)])), ...(BL.errors || []).map(x => el('p', 'mut', 'Не се отвори: ' + x)), bt);
  }
  if (tab === 'chg') { const m = changes.filter(c => c.cls === S.cls); return p.replaceChildren(...(m.length ? m.flatMap(c => [el('h3', '', new Date(c.when).toLocaleString('bg-BG')), ...c.changes.map(x => el('p', '', x))]) : [el('p', '', 'Още няма засечени промени за този клас. Когато данните се сменят, тук ще видиш какво е било и какво е станало.')])); }
  p.replaceChildren(...HOW.map(h => HOWWEB[h[0].split(' ')[0]] || h).flatMap(([a, b]) => [el('h3', '', a), el('p', '', b)]));
}
function stop() { worker?.terminate(); worker = null; const b = $('pbar'); if (b) b.hidden = true; if ($('calc')) $('calc').disabled = false; }
function run(target, prio = []) {
  if (!D) return; stop(); const id = ++job; worker = new Worker('worker.js', { type: 'module' }); if (!target && $('pbar')) { $('pbar').hidden = false; $('pbar').removeAttribute('value'); $('calc').disabled = true; }
  worker.onmessage = ({ data: m }) => { if (m.id !== id) return; if (m.p) { if ($('pbar')) $('pbar').value = m.p; return; } stop(); if (m.error) notice = 'Грешка в сметката: ' + m.error; else { notice = ''; R = m.target; O = m.order; if (!target) tab = 'dmg'; } draw(); props(); };
  worker.onerror = () => { stop(); notice = 'Сметката не можа да тръгне.'; draw(); };
  worker.postMessage({ id, d: { talents: D.talents, spell_desc: D.spell_desc }, st: { ...S.st }, goal: S.goal, rogue: rogue(), published: !!onKey, capstone: S.cap !== false ? S.tree : null, target, prio });
}
async function status(first) {
  try {
    const s = await (await fetch('/api/status')).json(); if (s.sim.version !== status.sv) { const had = status.sv !== undefined; status.sv = s.sim.version; if (had && D) X.load(); }
    const c = s.classes[S.cls];
    $('status').textContent = s.running ? 'Проверявам за промени…' : c?.error ? `Няма връзка с източника. Ползвам данни от ${gen || '?'}.` : s.checked ? `Проверено ${new Date(s.checked).toLocaleString('bg-BG')}, данни от ${c?.generated || '?'}${s.sim.version ? ', симулатор ' + s.sim.version : s.sim.running ? ', симулаторът се тегли' : ''}` : '';
    if (!s.running && s.checked !== status.last) { // reload the trees only when the data really changed
      const old = status.chg; status.last = s.checked; changes = await (await fetch('/api/changes')).json(); status.chg = changes[0]?.when;
      if (!D || (!first && old !== status.chg)) await loadClass(); else if (!X.state.busy) pane();
    }
  } catch { $('status').textContent = STOPPED; }
}
opt($('cls'), Object.entries(A.CL), S.cls); $('lvl').value = S.lvl; $('wish').value = S.wish;
$('cls').onchange = async e => { save(); S.cls = e.target.value; S.wish = $('wish').value = ''; S.tree = A.DMG[S.cls]; S.side = 'none'; await loadClass(); };
$('race').onchange = e => { S.race = S.st.race = e.target.value; X.clear(); draw(); };
$('lvl').onchange = e => { S.lvl = Math.max(1, Math.min(60, Math.round(Number(e.target.value)) || 60)); e.target.value = S.lvl; bar(); draw(); };
const refind = () => { X.clear(); save(); pane(); if (BL) find(); };
$('tree').onchange = e => { S.tree = +e.target.value; refind(); }; $('use').onchange = e => { S.use = e.target.value; refind(); }; $('side').onchange = e => { S.side = e.target.value; refind(); }; $('level').onchange = e => { S.level = e.target.checked; refind(); };
$('wish').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('go').click(); } };
$('go').onclick = async () => {
  S.wish = $('wish').value.trim();
  if (S.wish) { const u = A.understand(S.wish, { cls: S.cls }); save(); S.cls = u.cls; Object.assign(S, { tree: u.tree, use: u.use, side: u.side, level: u.level }); await loadClass(); if (u.impossible) { notice = `${A.CL[u.cls]} не може да ${u.impossible === 'heal' ? 'лекува' : 'танкува'}.`; draw(); } }
  await find();
};
if (TOUCH) { $('minus').hidden = false; $('minus').onclick = () => { minus = !minus; $('minus').setAttribute('aria-pressed', minus); $('minus').classList.toggle('primary', minus); }; }
$('order').onclick = () => { onKey = null; run({ ...R }); }; $('reset').onclick = () => { R = {}; notice = ''; touched(); };
$('tsearch').oninput = filterTalents;
$('share').onclick = async () => {
  if (!D) return;
  const code = E.sum(R) ? toCode(D, R) : '';
  const p = new URLSearchParams(); if (S.lvl !== 60) p.set('lvl', S.lvl); if (S.race) p.set('race', S.race); p.set('tree', S.tree);
  const hash = `#${S.cls}/${code}?${p.toString()}`;
  const url = location.origin + location.pathname + hash;
  history.replaceState(null, '', hash);
  try { await navigator.clipboard.writeText(url); $('share').textContent = 'Линкът е копиран'; setTimeout(() => $('share').textContent = 'Сподели линк', 1800); } catch { prompt('Линк към билда:', url); }
};
$('copy').onclick = async () => { const c = toCode(D, R); try { await navigator.clipboard.writeText(c); $('copy').textContent = 'Копирано'; setTimeout(() => $('copy').textContent = 'Копирай код', 1500); } catch { prompt('Код на билда:', c); } };
$('paste').onclick = () => { if (!D) return; const c = prompt('Сложи код на билд за ' + A.CL[S.cls] + ':'); if (c == null) return; const q = fromCode(D, T, c); if (!q) { notice = 'Този код не става за сегашното дърво.'; return draw(); } R = q; notice = ''; touched(); };
$('upd').onclick = async () => { $('upd').disabled = true; $('status').textContent = 'Проверявам за промени…'; try { await fetch('/api/update', { method: 'POST', headers: { 'x-planner': '1' } }); } catch {} await status(); $('upd').disabled = false; };
$('cmpBtn').onclick = () => { cmpOn = !cmpOn; $('cmpBtn').setAttribute('aria-pressed', cmpOn); draw(); };
$('moref').onclick = () => { const g = $('got'); g.hidden = !g.hidden; $('moref').setAttribute('aria-pressed', !g.hidden); };
for (const b of document.querySelectorAll('#mainnav button')) b.onclick = () => setView(b.dataset.v);
async function applyHash() {
  const h = location.hash.slice(1); if (!h) return false;
  const [path, qs = ''] = h.split('?'), [cls, code = ''] = path.split('/');
  if (!A.CL[cls]) return false;
  const p = new URLSearchParams(qs);
  S.cls = cls;
  if (p.has('lvl')) S.lvl = Math.max(1, Math.min(60, Math.round(Number(p.get('lvl'))) || 60));
  if (p.has('race')) S.race = p.get('race');
  if (p.has('tree')) S.tree = Math.max(0, Math.min(2, +p.get('tree') || 0));
  $('lvl').value = S.lvl;
  await loadClass();
  if (code && D) { const q = fromCode(D, T, code); if (q) { R = q; O = []; draw(); } }
  return true;
}
addEventListener('hashchange', applyHash);
if (!(await applyHash())) await loadClass();
await status(true); if (!WEB) setInterval(status, 15000);
