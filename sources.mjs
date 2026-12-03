// Reads published builds: both calculator codes and plain "5/5 Talent Name" text.
import * as E from './public/engine.js';
const strip = h => h.replace(/<(script|style|svg)[^]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|&rsquo;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
export function decode(T, code) {
  const r = {}, p = code.split('-');
  for (let t = 0; t < 3; t++) {
    const L = T.filter(x => x.tree === t).sort((a, b) => a.row - b.row || a.col - b.col), s = p[t] || '';
    if (s.length > L.length) return null;
    for (let i = 0; i < s.length; i++) if (+s[i]) r[L[i].key] = +s[i];
  }
  return r;
}
const sections = h => { // [heading, html after it]
  const m = [...h.matchAll(/<h([1-4])[^>]*>([^]*?)<\/h\1>/g)];
  return m.map((x, i) => [strip(x[2]), h.slice(x.index + x[0].length, m[i + 1]?.index ?? h.length)]);
};
export function readPage(T, html, url) {
  const out = [], seen = new Set(); let rejected = 0;
  const site = new URL(url).hostname, page = strip(html.match(/<title>([^]*?)<\/title>/)?.[1] || '');
  const add = (r, label, how, order) => {
    if (!r || E.sum(r) < 30) return;
    if (!E.legal(T, r)) { rejected++; return; }
    const k = JSON.stringify(Object.entries(r).sort()); if (seen.has(k)) return; seen.add(k);
    out.push({ site, url, label: label.slice(0, 110), page, how, ranks: r, ...(order ? { order } : {}) });
  };
  let head = '';
  // calculator codes: in links, or bare digits in the page (must be a full legal 51-point build)
  for (const m of html.matchAll(/<h([1-4])[^>]*>([^]*?)<\/h\1>|[0-5]{0,20}-[0-5]{0,20}-?[0-5]{0,20}/g)) {
    if (m[2]) { head = strip(m[2]); continue; }
    if (m[0].length < 14) continue;
    const r = decode(T, m[0]); if (r && E.sum(r) === 51) add(r, head || page, 'код');
  }
  const names = [...T].sort((a, b) => b.name.length - a.name.length), count = {};
  for (const x of T) count[x.name] = (count[x.name] || 0) + 1;
  const starts = t => names.find(n => count[n.name] === 1 && t.startsWith(n.name) && !/^[a-z]/.test(t.slice(n.name.length)));
  const ends = t => names.find(n => count[n.name] === 1 && t.endsWith(n.name));
  const texts = sections(html).map(([h, b]) => [h, strip(b)]); texts.push([page, strip(html)]);
  for (const [h, txt] of texts) {
    for (const before of [false, true]) { // "5/5 Name" or "Name 5/5"
      const r = {}, order = [];
      for (const m of txt.matchAll(/(\d)\s*\/\s*(\d)/g)) {
        const x = before ? ends(txt.slice(Math.max(0, m.index - 45), m.index).trim()) : starts(txt.slice(m.index + m[0].length).trim());
        if (!x || +m[2] !== x.max || +m[1] > x.max || !+m[1]) continue;
        r[x.key] = Math.max(r[x.key] || 0, +m[1]); if (!order.includes(x.key)) order.push(x.key);
      }
      if (E.sum(r) >= 41 && E.sum(r) <= 51 && E.legal(T, r)) add(r, h, 'текст', order);
    }
    // "12 Spirit Tap 13 Spirit Tap": one talent per level
    const r = {}, order = []; let next = 10;
    for (const m of txt.matchAll(/\b(\d\d) (?=[A-Z])/g)) {
      if (+m[1] !== next) continue; const x = starts(txt.slice(m.index + 3)); if (!x) continue;
      r[x.key] = (r[x.key] || 0) + 1; if (!order.includes(x.key)) order.push(x.key); next++;
    }
    if (next === 61) add(r, h, 'текст', order);
  }
  return { builds: out, rejected };
}
export function pagesFor(c) {
  return [`https://wowforever.be/classes/${c}/leveling/`, `https://wowforeverbuilds.com/pvp/${c}`, `https://talentsforever.com/${c}/builds`, `https://talentsforever.com/${c}/leveling`,
    `https://damagemeters.com/forever/builds/${c}`, `https://timesaver.gg/tools/wow-forever/talent-calculator/${c}`, `https://classicwowforever.com/talents/${c}/`, `https://expcarry.com/wow-forever-${c}-guide`];
}
export async function collect(c, T, get) {
  const urls = new Set(pagesFor(c)), errors = [], builds = []; let rejected = 0;
  const load = async u => { try { return await get(u); } catch (e) { errors.push(u + ': ' + (e.message || e)); return ''; } };
  const idx = await load(`https://wowforever.be/classes/${c}/`);
  for (const m of idx.matchAll(new RegExp(`href="(/classes/${c}/[a-z-]+/)"`, 'g'))) if (!/lockpick|portal|scroll|class-quest|poison/.test(m[1])) urls.add('https://wowforever.be' + m[1]);
  const dm = await load(`https://damagemeters.com/forever/builds/${c}`);
  for (const m of dm.matchAll(new RegExp(`href="(/forever/builds/${c}/[a-z0-9-]+)"`, 'g'))) urls.add('https://damagemeters.com' + m[1]);
  const gi = await load(`https://wowforeverbuilds.com/guides/${c}`);
  for (const m of [...gi.matchAll(/href="(\/guide\/[a-z0-9-]+)"/g)].slice(0, 12)) if (m[1].includes(c)) urls.add('https://wowforeverbuilds.com' + m[1]);
  for (const u of urls) { const h = await load(u); if (!h) continue; const r = readPage(T, h, u); builds.push(...r.builds); rejected += r.rejected; await new Promise(s => setTimeout(s, 300)); }
  return { when: new Date().toISOString(), builds, rejected, errors, pages: urls.size };
}
