import fs from 'node:fs/promises';
// Reads the talent data, the published builds and the newest simulator. Used by the daily job.
import { update, builds, CLASSES } from '../server.mjs'; import * as sim from '../sim.mjs';
const s = await update(), bad = CLASSES.filter(c => !s.classes[c].ok); if (bad.length) console.log('стари данни за: ' + bad.map(c => c + ' ' + s.classes[c].error).join(', '));
for (const c of CLASSES) { const b = await builds(c, true); console.log(c, b.builds.length, 'билда', b.stale ? '(старите)' : ''); }
// remembers when each class was last read successfully, so the site never claims a check that failed
const f = new URL('../data/status.json', import.meta.url), old = JSON.parse(await fs.readFile(f, 'utf8').catch(() => '{}')), st = {};
for (const c of CLASSES) st[c] = { ok: s.classes[c].ok, error: s.classes[c].error, when: s.classes[c].ok ? s.checked : old[c]?.when || null };
await fs.writeFile(f, JSON.stringify(st, null, 1));
await sim.updateSim(true); console.log('симулатор', sim.sim.version, sim.sim.error || ''); process.exit();
