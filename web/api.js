// On the website there is no server: these answers come from ready files and from the visitor's own browser.
import { simulate, cancel } from './simpool.js';
import * as core from './simcore.js';
const real = window.fetch.bind(window), files = new Map();
const file = u => { if (!files.has(u)) files.set(u, real(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch(e => { files.delete(u); throw e; })); return files.get(u); };
const site = () => file('data/site.json');
// A new version may be published while the page is open: then the old simulator files are gone.
const simFile = async f => { try { return await file((await site()).sim + f); } catch { files.delete('data/site.json'); return file((await site()).sim + f); } };
async function answer(path, params, init) {
  const [, kind, cls] = path.match(/^\/api\/([a-z]+)(?:\/([a-z]+))?$/) || [], s = await site();
  if (kind === 'status') return s.status;
  if (kind === 'changes') return file('data/changes.json');
  if (kind === 'data') return file(`data/${cls}.json`);
  if (kind === 'builds') return file(`data/builds-${cls}.json`);
  if (kind === 'sim') return simFile(`info-${cls}.json`);
  if (kind === 'heals') return simFile(`heals-${cls}.json`);
  if (kind === 'items') { core.setData({ P: null, ITEMS: await simFile('items.json'), NAMES: null }); return core.search(cls, Number(params.get('slot')), (params.get('q') || '').slice(0, 60)); }
  if (kind === 'simrun') {
    if (typeof DecompressionStream === 'undefined' || typeof WebAssembly === 'undefined') return { error: 'браузърът е стар за симулатора' };
    const i = await simFile(`info-${cls}.json`), n = await site(); if (!i.match) return { error: 'талантите на симулатора са различни от сегашните' };
    try { return await simulate({ base: new URL(n.sim, location.href).href, cdn: n.cdn, hash: n.hash }, cls, JSON.parse(init.body)); } catch (e) { files.delete('data/site.json'); if (/липсва|не се изтегли/.test(e.message)) return { error: 'симулаторът не се зареди. Опитай пак или презареди страницата' }; return { error: String(e.message || e) }; }
  }
  throw new Error('няма ' + path);
}
window.fetch = async (u, init) => {
  if (typeof u !== 'string' || !u.startsWith('/api/')) return real(u, init);
  const p = new URL(u, location.href); return new Response(JSON.stringify(await answer(p.pathname, p.searchParams, init)), { headers: { 'Content-Type': 'application/json' } });
};
export { cancel };
