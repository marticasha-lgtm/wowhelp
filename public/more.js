// Simulator, gear, healing, spell list: the parts that work for every class.
import { SPEED, COMPARING, stopSim } from './env.js';
import * as E from './engine.js';
import * as A from './advise.js';
import * as H from './heal.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const F = n => Math.round(n).toLocaleString('bg-BG');
const post = async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'x-planner': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error('програмата не отговаря'); const j = await r.json(); if (j.error) throw new Error(j.error); return j; };
export const sorted = t => [...t.talents].sort((x, y) => x.row - y.row || x.col - y.col);
export const toCode = (D, r) => D.talents.trees.map((t, i) => sorted(t).map(x => r[i + ':' + x.name] || 0).join('').replace(/0+$/, '')).join('-');
export function fromCode(D, T, c) {
  if (!/^\d*(-\d*){0,2}$/.test(c.trim())) return null;
  const r = {}, p = c.trim().split('-');
  for (let i = 0; i < p.length; i++) {
    const s = sorted(D.talents.trees[i]); if (p[i].length > s.length) return null;
    for (let k = 0; k < p[i].length; k++) if (+p[i][k]) r[i + ':' + s[k].name] = +p[i][k];
  }
  return E.sum(r) && E.legal(T, r) ? r : null;
}
const SLOTS = ['Глава', 'Врат', 'Рамене', 'Гръб', 'Гърди', 'Китки', 'Ръце', 'Кръст', 'Крака', 'Стъпала', 'Пръстен 1', 'Пръстен 2', 'Тринкет 1', 'Тринкет 2', 'Дясна ръка', 'Лява ръка', 'Лък, жезъл или друго'];
const STAT = { str: 'Strength', agi: 'Agility', int: 'Intellect', spi: 'Spirit', sp: 'Spell Power', ap: 'Attack Power', rap: 'Ranged Attack Power', hit: 'Hit rating', crit: 'Crit rating', haste: 'Haste rating', exp: 'Expertise rating' };
const CASTER = ['int', 'spi', 'sp', 'hit', 'crit', 'haste'], MELEE = ['str', 'agi', 'ap', 'hit', 'crit', 'haste', 'exp'];
const statsFor = (cls, v) => cls === 'hunter' ? ['agi', 'int', 'ap', 'rap', 'hit', 'crit', 'haste'] : ['priest', 'mage', 'warlock'].includes(cls) || /Elemental|Balance/.test(v.name) ? CASTER : cls === 'paladin' || cls === 'shaman' ? [...MELEE, 'int', 'sp'] : MELEE;

export function setup(ctx) {
  const M = { fail: false, info: null, coefs: null, out: null, token: 0, busy: '', prog: 0, cls: null };
  const variants = () => (M.info?.list || []).filter(v => v.trees.includes(+ctx.S.tree));
  const variant = () => { const l = variants(); return l.find(v => v.key === ctx.S.variant) || (ctx.S.side === 'tank' && l.find(v => v.tank)) || l[0]; };
  const gearOf = v => ctx.S.gear[v.key] ||= {};
  const stopAll = () => { M.token++; if (M.busy) stopSim(); M.busy = ''; };
  const clear = () => { stopAll(); M.out = null; };
  async function load() {
    const cls = ctx.S.cls; clear(); M.cls = cls; M.info = M.coefs = null; M.fail = false;
    try {
      const i = await (await fetch('/api/sim/' + cls)).json(); if (M.cls !== cls) return; M.info = i;
      if (H.canHeal(cls)) { const c = await (await fetch('/api/heals/' + cls)).json(); if (M.cls === cls) M.coefs = c; }
    } catch { if (M.cls === cls) M.fail = true; }
    if (M.cls === cls) ctx.pane();
  }
  // One calculation at a time. `go` runs one simulation and stops everything once the user leaves or presses Stop.
  async function job(title, fn) {
    clear(); const id = M.token, cls = ctx.S.cls, v = variant(), set = { race: ctx.S.race, gear: { ...gearOf(v) }, solo: ctx.S.solo, seconds: ctx.S.secs };
    M.busy = title; M.prog = 0; ctx.pane();
    const alive = () => { if (id !== M.token) throw 0; };
    const step = p => { alive(); M.prog = p; const b = document.getElementById('sbar'); if (b) b.value = p; };
    const go = async (ranks, o = {}) => { alive(); const r = await post('/api/simrun/' + cls, { variant: v.id, ...set, ranks, ...o, iterations: Math.max(100, Math.round((o.iterations || 1000) * SPEED)) }); alive(); return r; };
    let out;
    try { out = await fn({ v, go, step, alive }); } catch (e) { out = [el('p', 'bad', 'Не стана: ' + (e?.message || e))]; }
    if (id === M.token) { M.out = out; M.busy = ''; ctx.pane(); }
  }
  const table = (h, rows, best) => {
    const w = el('div', 'tw'), t = el('table'), r = el('tr'); h.forEach((x, i) => r.append(el('th', i ? 'n' : '', x))); t.append(r);
    rows.forEach((q, k) => { const tr = el('tr', k === best ? 'best' : ''); q.forEach((x, i) => { const td = el('td', i ? 'n' : ''); td.append(x); tr.append(td); }); t.append(tr); });
    w.append(t); return w;
  };
  const bar = f => { const d = el('div', 'bar'), i = el('i'); i.style.width = Math.max(1, Math.min(1, f) * 100) + '%'; d.append(i); return d; };
  const btn = (t, f, c) => { const b = el('button', c || '', t); b.onclick = f; return b; };
  const err = r => 1.96 * r.sd / Math.sqrt(r.n), tie = (a, b) => Math.abs(a.dps - b.dps) <= Math.hypot(err(a), err(b));
  const pts = r => A.split(ctx.T, r).join(' / '), pct = (a, b) => ((a / b - 1) * 100).toFixed(1) + '%';

  const one = () => job('Смятам билда', async ({ v, go }) => {
    const r = await go(ctx.R, { iterations: 5000 }), top = r.actions[0]?.dps || 1, big = el('div', 'big');
    big.append(el('b', '', F(r.dps)), el('span', '', 'демидж в секунда'));
    return [big, el('p', 'mut', `Средно от ${F(r.n)} боя по около ${F(r.secs)} секунди. Грешка от случайност: ± ${err(r).toFixed(1)}.${r.oom > 1 ? ` Без мана си около ${F(r.oom)} секунди.` : ''}`),
      ...(v.tank ? [el('p', '', `Заплаха в секунда: ${F(r.tps)}. Поемаш ${F(r.dtps)} демидж в секунда. Шанс да умреш: ${(r.death * 100).toFixed(0)}%. Приема се, че те лекуват редовно.`)] : []),
      table(['Умение', '', 'На секунда', 'Дял', 'Удари на бой', 'Крит'], r.actions.slice(0, 20).map(a => [a.name, bar(a.dps / top), a.dps.toFixed(1), (a.dps / r.dps * 100).toFixed(1) + '%', a.hits.toFixed(1), a.hits ? (a.crits / a.hits * 100).toFixed(0) + '%' : '']))];
  });
  const compare = () => job(COMPARING, async ({ v, go, step, alive }) => {
    if (!ctx.BL) { await ctx.readBuilds(); alive(); }
    const c = [], seen = new Set();
    const add = (r, n) => { const k = toCode(ctx.D, r); if (seen.has(k) || E.sum(r) !== 51 || !E.legal(ctx.T, r)) return; seen.add(k); c.push({ ranks: { ...r }, name: n }); };
    add(ctx.R, 'Твоят билд сега');
    const w = v.talents && fromCode(ctx.D, ctx.T, v.talents); if (w) add(w, 'wowsims.com');
    for (const b of ctx.BL?.builds || []) if (A.mainTree(ctx.T, b.ranks) === +ctx.S.tree) add(b.ranks, b.site);
    if (!c.length) return [el('p', '', 'Няма готови билдове за това дърво.')];
    for (const [i, x] of c.entries()) { step(i / c.length * .7); x.r = await go(x.ranks, { iterations: 500 }); }
    c.sort((a, b) => b.r.dps - a.r.dps); const top = c.slice(0, 12); const mine = c.find(x => x.name === 'Твоят билд сега'); if (mine && !top.includes(mine)) top.push(mine);
    for (const [i, x] of top.entries()) { step(.7 + i / top.length * .3); x.r = await go(x.ranks, { iterations: 5000 }); }
    top.sort((a, b) => b.r.dps - a.r.dps); const ties = top.filter(x => tie(x.r, top[0].r)).length;
    return [el('p', '', `Пробвах ${c.length} различни билда с едно и също снаряжение. ${ties > 1 ? `Първите ${ties} са почти наравно.` : 'Първият прави най-много демидж.'}${v.tank ? ' За танк гледай и колко поема.' : ''}`),
      table(['Откъде', 'Точки', 'Демидж в секунда', 'Спрямо първия', ...(v.tank ? ['Заплаха', 'Поема'] : []), ''], top.map(x => [x.name, pts(x.ranks), F(x.r.dps), x === top[0] ? '' : pct(x.r.dps, top[0].r.dps), ...(v.tank ? [F(x.r.tps), F(x.r.dtps)] : []), btn('Сложи', () => ctx.apply({ ...x.ranks }))]), 0)];
  });
  const improve = () => job('Местя точки и търся повече демидж', async ({ v, go, step }) => {
    if (E.sum(ctx.R) !== 51) return [el('p', '', 'Първо сложи билд с 51 точки.')];
    let r = { ...ctx.R }, cur = await go(r, { iterations: 6000 }); const first = cur, log = [], ROUNDS = 6, tabu = new Set();
    for (let k = 0; k < ROUNDS; k++) {
      const loss = [], gain = [], sp = A.split(ctx.T, r), have = ctx.T.filter(x => r[x.key] && x.row < 7), open = ctx.T.filter(x => (r[x.key] || 0) < x.max && sp[x.tree] >= 5 * (x.row - 1)), all = have.length + open.length; let i = 0;
      for (const x of have) { step((k + i++ / all) / ROUNDS); const q = { ...r, [x.key]: r[x.key] - 1 }; if (!q[x.key]) delete q[x.key]; loss.push([x, cur.dps - (await go(q, { iterations: 800 })).dps]); }
      for (const x of open) { step((k + i++ / all) / ROUNDS); gain.push([x, (await go({ ...r, [x.key]: (r[x.key] || 0) + 1 }, { iterations: 800 })).dps - cur.dps]); }
      const pairs = [];
      for (const [a, l] of loss) for (const [b, g] of gain) { if (a === b) continue; const q = { ...r, [a.key]: r[a.key] - 1, [b.key]: (r[b.key] || 0) + 1 }; if (!q[a.key]) delete q[a.key]; if (E.legal(ctx.T, q) && !tabu.has(toCode(ctx.D, q))) pairs.push([g - l, q, a, b]); }
      pairs.sort((x, y) => y[0] - x[0]); let hit = null;
      for (const [, q, a, b] of pairs.slice(0, 8)) { const t = await go(q, { iterations: 6000 }); if (t.dps - cur.dps > Math.hypot(err(t), err(cur))) { hit = { q, t, a, b }; break; } tabu.add(toCode(ctx.D, q)); }
      if (!hit) break; log.push([hit.a.name + ' → ' + hit.b.name, '+' + (hit.t.dps - cur.dps).toFixed(1)]); r = hit.q; cur = hit.t;
    }
    if (!log.length) return [el('p', '', 'Не намерих по-добро място за нито една точка. Може да има съвсем различен билд, който е по-силен. Виж „Кой билд е най-силен“.')];
    return [el('p', '', `${F(first.dps)} → ${F(cur.dps)} демидж в секунда. Точки: ${pts(r)}.`), table(['Преместена точка', 'Печелиш'], log), el('p', 'mut', 'Гледа само демидж. Може да махне талант за оцеляване, който ти харесва.' + (v.tank ? ' За танк това не е препоръчително.' : '')), btn('Сложи подобрения билд', () => ctx.apply(r), 'primary')];
  });
  const weights = () => job('Пробвам всеки стат', async ({ v, go, step }) => {
    const k = statsFor(ctx.S.cls, v), b = await go(ctx.R, { iterations: 12000 }), rows = [];
    for (const [i, s] of k.entries()) { step(i / k.length); const t = await go(ctx.R, { iterations: 12000, bonus: { [s]: 40 } }); rows.push([STAT[s], (t.dps - b.dps) / 4, Math.hypot(err(t), err(b)) / 4]); }
    rows.sort((x, y) => y[1] - x[1]); const top = Math.max(.01, rows[0][1]);
    return [el('p', '', 'Колко демидж в секунда печелиш от 10 точки, при сегашното снаряжение.'), table(['Стат', '', 'За 10 точки'], rows.map(([n, x, e]) => [n, bar(Math.max(0, x) / top), Math.abs(x) <= e ? 'почти нищо' : (x > 0 ? '+' : '') + x.toFixed(2)]))];
  });
  const races = () => job('Пробвам всяка раса', async ({ go, step }) => {
    const l = ['Horde', 'Alliance'].flatMap(f => (ctx.D.racials?.[f] || []).filter(x => x.classes.includes(A.CL[ctx.S.cls])).map(x => x.race)), out = [];
    for (const [i, n] of l.entries()) { step(i / l.length); out.push([n, await go(ctx.R, { race: n, iterations: 8000 })]); }
    out.sort((a, b) => b[1].dps - a[1].dps); const t = out.filter(x => tie(x[1], out[0][1])).length;
    return [el('p', '', t > 1 ? `Първите ${t} са почти наравно.` : 'Първата прави най-много демидж.'), table(['Раса', 'Демидж в секунда', 'Спрямо първата'], out.map(([n, r], i) => [n, F(r.dps), i ? pct(r.dps, out[0][1].dps) : '']), 0)];
  });
  const values = () => job('Махам талантите един по един', async ({ go, step }) => {
    const l = ctx.T.filter(x => ctx.R[x.key]), b = await go(ctx.R, { iterations: 8000 }), rows = [];
    for (const [i, x] of l.entries()) { step(i / l.length); const q = { ...ctx.R }; delete q[x.key]; const t = await go(q, { iterations: 4000 }); rows.push([x, b.dps - t.dps, Math.hypot(err(t), err(b)), ctx.R[x.key]]); }
    rows.sort((a, c) => c[1] - a[1]); const top = Math.max(.01, rows[0]?.[1] || 0);
    return [el('p', '', 'Колко демидж в секунда губиш, ако махнеш целия талант. Нула значи, че не помага за демидж или че симулаторът не го ползва.'), table(['Талант', '', 'Носи'], rows.map(([x, d, e, n]) => [`${x.name} ${n}/${x.max}`, bar(Math.max(0, d) / top), Math.abs(d) <= e ? 'около 0' : d.toFixed(1)]))];
  });

  function head(v) {
    const f = el('div', 'fields');
    const sel = (t, l, val, ch) => { const L = el('label', '', t), s = el('select'); for (const [a, b] of l) { const o = el('option', '', b); o.value = a; s.append(o); } s.value = val; s.onchange = () => { ch(s.value); clear(); ctx.save(); ctx.pane(); }; L.append(s); f.append(L); };
    sel('Стил', variants().map(x => [x.key, x.name]), v.key, x => ctx.S.variant = x);
    sel('Колко трае боят', [[30, '30 секунди'], [60, '1 минута'], [180, '3 минути'], [300, '5 минути']], ctx.S.secs, x => ctx.S.secs = +x);
    sel('Бъфове и отвари', [['0', 'Пълен рейд'], ['1', 'Без бъфове']], ctx.S.solo ? '1' : '0', x => ctx.S.solo = x === '1'); return f;
  }
  const retry = () => { const d = el('div'); d.append(el('p', '', 'Не се зареди. Провери интернета.'), btn('Опитай пак', load)); return d; };
  function notReady() {
    if (!M.info) return M.fail ? retry() : el('p', 'mut', 'Зареждам симулатора…');
    if (!M.info.ready) return el('p', '', M.info.error ? 'Симулаторът не можа да се изтегли: ' + M.info.error + '. Натисни „Обнови данните“.' : 'Симулаторът се тегли. Отнема около половин минута.');
    if (!M.info.match) return el('p', '', 'Талантите на този клас са се променили и симулаторът още не е обновен. Сметките са спрени, за да не са грешни.');
    if (!variants().length) return el('p', '', 'Това дърво е за лекуване. Виж „Лекуване“.');
    return null;
  }
  function simPane(p) {
    const n = notReady(); if (n) return p.replaceChildren(n);
    const v = variant(), acts = el('div', 'acts'), sum = E.sum(ctx.R);
    for (const [t, f, need, pr] of [['Сметни билда', one, 1, 1], ['Кой билд е най-силен', compare, 0], ['Подобри билда', improve, 1], ['Кой стат ми трябва', weights, 1], ['Коя раса е най-силна', races, 1], ['Колко носи всеки талант', values, 1]]) { const b = btn(t, f, pr ? 'primary' : ''); b.disabled = !!M.busy || !!(need && !sum); acts.append(b); }
    const out = [];
    if (M.busy) { const pr = el('progress'); pr.id = 'sbar'; pr.value = M.prog; out.push(el('p', 'mut', M.busy + '…'), pr, btn('Спри', () => { stopAll(); ctx.pane(); })); }
    else if (M.out) out.push(...M.out);
    else out.push(el('p', 'mut', sum ? 'Избери какво да сметна.' : 'Още нямаш билд. Натисни „Кой билд е най-силен“.'));
    p.replaceChildren(head(v), el('p', 'mut', `Смята се за ниво 60 срещу рейд бос, със снаряжението от „Снаряжение“.${sum && sum < 51 ? ' Билдът ти не е пълен, затова числото е по-ниско.' : ''}`), acts, ...out);
  }
  function gearPane(p) {
    const n = notReady(); if (n) return p.replaceChildren(n);
    const v = variant(), g = gearOf(v), list = el('div', 'gear'), changed = () => { clear(); ctx.save(); ctx.pane(); };
    SLOTS.forEach((sn, s) => {
      const id = g[s] ?? v.gear[s], row = el('div', 'gi' + (g[s] != null ? ' own' : ''));
      row.append(el('span', 'mut', sn), btn(id ? ctx.S.names[id] || M.info.names[id] || 'Предмет ' + id : 'Празно', () => pick(s)));
      if (g[s] != null) row.append(btn('Върни', () => { delete g[s]; changed(); }));
      list.append(row);
    });
    function pick(s) {
      const d = el('dialog'), q = el('input'), res = el('div', 'res'), foot = el('div', 'row'); q.placeholder = 'Име на предмета'; q.setAttribute('aria-label', 'Име на предмета'); let t, k = 0;
      const find = async () => {
        const me = ++k; let nodes;
        try { const r = await (await fetch(`/api/items/${ctx.S.cls}?slot=${s}&q=${encodeURIComponent(q.value)}`)).json(); nodes = r.length ? r.map(x => btn(`${x.name} (${x.lvl})`, () => { g[s] = x.id; ctx.S.names[x.id] = x.name; d.close(); changed(); }, 'q' + x.q)) : [el('p', 'mut', 'Няма такъв предмет.')]; }
        catch { nodes = [el('p', 'mut', 'Програмата не отговаря.')]; }
        if (me === k) res.replaceChildren(...nodes);
      };
      q.oninput = () => { clearTimeout(t); t = setTimeout(find, 200); };
      foot.append(btn('Остави празно', () => { g[s] = 0; d.close(); changed(); }), btn('Затвори', () => d.close()));
      d.append(el('h3', '', SLOTS[s]), q, res, foot); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); find();
    }
    p.replaceChildren(head(v), el('p', 'mut', 'Започваш с добро снаряжение от преди рейд. Натисни предмет, за да сложиш твоя. Омагьосванията остават същите. Предмети със случайни статове („of the Bear“) не се предлагат.'), list);
  }
  function healPane(p) {
    const cls = ctx.S.cls; if (!H.canHeal(cls)) return p.replaceChildren(el('p', '', 'Този клас не лекува.'));
    if (!M.coefs) return p.replaceChildren(M.fail ? retry() : el('p', 'mut', 'Зареждам…'));
    const st = ctx.S.heal, f = el('div', 'fields');
    for (const [k, n, mx] of [['hp', 'Healing Power', 3000], ['crit', 'Крит % за магии, без таланти', 100]]) { const l = el('label', '', n), i = el('input'); i.type = 'number'; i.min = 0; i.max = mx; i.value = st[k]; i.onchange = () => { const x = Number(i.value); if (i.value === '' || !(x >= 0 && x <= mx)) { i.value = st[k]; return; } st[k] = x; ctx.save(); ctx.pane(); }; l.append(i); f.append(l); }
    const o = H.calc(ctx.D, cls, ctx.T, ctx.R, st, ctx.S.lvl, M.coefs), bh = Math.max(...o.rows.map(r => r.hps)), bm = Math.max(...o.rows.map(r => r.hpm));
    p.replaceChildren(f, el('p', '', `За ниво ${ctx.S.lvl}, с талантите, които си сложил горе.`),
      table(['Умение', 'Лекува общо', 'Най-много цели', 'За секунда каст', 'Мана', 'За 1 мана'], o.rows.map(r => [r.name + (r.rank ? ' ' + r.rank : '') + (r.assumed ? ' *' : ''), F(r.total) + (r.hot && r.direct ? ` (${F(r.direct)} + ${F(r.hot)})` : ''), String(r.targets), F(r.hps) + (r.hps === bh ? ' ★' : ''), F(r.cost), r.hpm.toFixed(2) + (r.hpm === bm ? ' ★' : '')])),
      el('p', 'mut', `★ е най-доброто в колоната. Общото лекуване се дели на времето за каст, дори умението да лекува постепенно. Груповите умения се смятат за пълна група.${o.rows.some(r => r.assumed) ? ' При * помощта от Healing Power е предположение.' : ''}`),
      el('p', 'mut', (o.used.length ? 'Сметнати таланти: ' + o.used.join(', ') + '. ' : 'Няма сметнати таланти. ') + (o.skipped.length ? 'Несметнати: ' + o.skipped.join(', ') + '.' : '')));
  }
  function spellPane(p) {
    const seen = new Set(), rows = [];
    for (const k in ctx.D.spell_desc) {
      const n = k.split('|')[1]; if (seen.has(n)) continue; seen.add(n);
      const s = E.spellAt(ctx.D, n, ctx.S.lvl); if (!s?.d || /Passive/.test((s.l || []).flat().join())) continue;
      const t = ctx.T.find(x => x.name === n); if (t && !ctx.R[t.key]) continue; rows.push([n, s]);
    }
    rows.sort((a, b) => a[0].localeCompare(b[0]));
    const q = el('input'), box = el('div', 'spells'); q.placeholder = 'Търси умение'; q.setAttribute('aria-label', 'Търси умение');
    const show = () => box.replaceChildren(...rows.filter(([n, s]) => (n + s.d).toLowerCase().includes(q.value.toLowerCase())).map(([n, s]) => { const d = el('div', 'spell'); d.append(el('h3', '', n + (s.r ? ' ' + s.r : '')), el('p', 'mut', (s.l || []).flat().filter(Boolean).join(', ')), el('p', '', s.d)); return d; }));
    q.oninput = show; show(); p.replaceChildren(el('p', '', `Най-високият ранг на всяко умение за ниво ${ctx.S.lvl}, без бонуси от таланти и снаряжение.`), q, box);
  }
  return { load, clear, state: M, sim: simPane, gear: gearPane, heal: healPane, spells: spellPane };
}
