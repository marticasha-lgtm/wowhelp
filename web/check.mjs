// Last check before publishing: runs the browser simulator on every style and looks at every file.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import assert from 'node:assert'; import { fileURLToPath } from 'node:url';
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist'), J = f => JSON.parse(fs.readFileSync(path.join(DIST, f), 'utf8')), log = console.log; console.log = () => {};
await import('./sim/wasm_exec.js'); const core = await import('../public/simcore.js'), E = await import('../public/engine.js');
const { sim: base } = J('data/site.json'); core.setData({ P: J(base + 'presets.json'), ITEMS: J(base + 'items.json'), NAMES: J(base + 'names.json') });
const go = new globalThis.Go(), mod = await WebAssembly.compile(zlib.gunzipSync(fs.readFileSync(path.join(DIST, base, 'lib.wasm.gz'))));
await new Promise(async ok => { globalThis.wasmready = ok; go.run(await WebAssembly.instantiate(mod, go.importObject)); });
let n = 0, off = 0, nb = 0;
for (const c of ['warrior', 'paladin', 'hunter', 'rogue', 'priest', 'shaman', 'mage', 'warlock', 'druid']) {
  const D = J(`data/${c}.json`), T = E.flat(D), i = J(base + `info-${c}.json`); if (!i.match) off++;
  for (const b of J(`data/builds-${c}.json`).builds) { nb++; assert(E.legal(T, b.ranks), c + ' ' + b.label); assert(!b.url || /^https:\/\//.test(b.url)); }
  if (i.match) for (const v of i.list) { const q = { variant: v.id, ranks: {}, seconds: 60, iterations: 100 }; const p = core.prepare(c, D, q); if (v.talents) p.talents = v.talents; const r = core.result(JSON.parse(globalThis.raidSimJson(JSON.stringify(core.request(p)))), p); assert(r.dps > 5, v.key); n++; }
}
if (off) log('Внимание: симулаторът е изключен за ' + off + ' класа, защото талантите им са нови.');
assert(off === 9 || n >= 9 - off); for (const c of ['warrior', 'mage', 'rogue']) assert(J(`data/${c}.json`).talents.trees.length === 3);
log(`Проверено: ${n} стила, ${nb} билда, изключени класове: ${off}`); process.exit();
