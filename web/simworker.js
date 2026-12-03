// One simulator. The page starts several of these and shares the work between them.
import './wasm_exec.js';
import * as core from './simcore.js';
const ARG = new URL(self.location.href).searchParams, BASE = ARG.get('sim'), CDN = ARG.get('cdn'), HASH = ARG.get('hash'), data = {};
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('липсва ' + u); return r.json(); };
// The big file may come from a free file network. It is used only when it is exactly the file we published.
async function engine() {
  for (const u of [CDN, BASE + 'lib.wasm.gz'].filter(Boolean)) try {
    const r = await fetch(u); if (!r.ok) continue; const b = await r.arrayBuffer();
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (h === HASH) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } catch {}
  throw new Error('симулаторът не се изтегли');
}
const ready = (async () => {
  const [P, ITEMS, NAMES, bytes] = await Promise.all([json(BASE + 'presets.json'), json(BASE + 'items.json'), json(BASE + 'names.json'), engine()]);
  core.setData({ P, ITEMS, NAMES });
  const go = new Go(), ok = new Promise(r => { self.wasmready = r; });
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
  go.run(instance).then(() => { throw new Error('симулаторът спря'); }); await ok;
})();
console.log = () => {};
ready.catch(() => {});
onmessage = async ({ data: m }) => {
  try {
    await ready; const d = data[m.cls] ||= await json('data/' + m.cls + '.json');
    const o = { ...core.prepare(m.cls, d, m.q), iterations: m.iterations, seed: m.seed };
    const t = self.raidSimJson(JSON.stringify(core.request(o))); if (!t) throw new Error('симулаторът не отговори');
    postMessage({ id: m.id, r: core.result(JSON.parse(t), o) });
  } catch (e) { postMessage({ id: m.id, error: String(e.message || e) }); }
};
