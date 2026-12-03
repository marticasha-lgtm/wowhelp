// Splits one calculation between several simulators and joins the answers.
export const SIZE = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1, matchMedia('(pointer:coarse)').matches ? 3 : 8, navigator.deviceMemory ? navigator.deviceMemory * 1.5 | 0 || 1 : 8));
let seq = 0; const pool = [], wait = new Map();
function spawn({ base, cdn, hash }) {
  const w = { w: new Worker('simworker.js?' + new URLSearchParams({ sim: base, cdn, hash }), { type: 'module' }), done: 0, busy: 0 };
  w.w.onmessage = ({ data: m }) => { const k = wait.get(m.id); wait.delete(m.id); if (!k) return; w.busy--; if (m.error) { k.no(new Error(m.error)); kill(w, new Error(m.error)); } else k.ok(m.r); };
  w.w.onerror = e => kill(w, new Error('симулаторът спря' + (e.message ? ': ' + e.message : ''))); return w;
}
function kill(w, e) { w.w.terminate(); const i = pool.indexOf(w); if (i >= 0) pool.splice(i, 1); for (const [id, k] of wait) if (k.w === w) { wait.delete(id); k.no(e); } }
function ask(w, m) { return new Promise((ok, no) => { const id = ++seq; wait.set(id, { ok, no, w }); w.busy++; w.done += m.iterations; w.w.postMessage({ ...m, id }); }); }
export function join(rs) {
  const n = rs.reduce((a, r) => a + r.n, 0), av = k => rs.reduce((a, r) => a + r[k] * r.n, 0) / n, dps = av('dps'), by = new Map();
  for (const r of rs) for (const a of r.actions) { const e = by.get(a.name) || { name: a.name, dps: 0, casts: 0, hits: 0, crits: 0 }; for (const k of ['dps', 'casts', 'hits', 'crits']) e[k] += a[k] * r.n / n; by.set(a.name, e); }
  return { dps, sd: Math.sqrt(rs.reduce((a, r) => a + r.n * (r.sd ** 2 + (r.dps - dps) ** 2), 0) / n), n, tps: av('tps'), dtps: av('dtps'), death: av('death'), oom: av('oom'), secs: av('secs'), actions: [...by.values()].sort((a, b) => b.dps - a.dps) };
}
export async function simulate(base, cls, q) {
  // a simulator keeps memory from old fights, so an idle one is replaced after a while
  for (const w of [...pool]) if (!w.busy && w.done > 6000) kill(w, new Error('сменен'));
  const total = Math.max(100, Math.min(20000, q.iterations | 0)), k = Math.max(1, Math.min(SIZE, Math.floor(total / 50)));
  while (pool.length < k) pool.push(spawn(base));
  try { return join(await Promise.all(Array.from({ length: k }, (_, i) => ask(pool[i], { cls, q, iterations: Math.floor(total / k) + (i < total % k ? 1 : 0), seed: 101 + i * 1000003 })))); } catch (e) { cancel(); throw e; }
}
// Stop means stop: nothing keeps using the processor.
export const cancel = () => { for (const w of [...pool]) if (w.busy) kill(w, new Error('спряно')); };
