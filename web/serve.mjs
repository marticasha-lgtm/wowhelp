// Local preview of web/dist with the same headers Firebase will send. Only this PC can open it.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WEB = path.dirname(fileURLToPath(import.meta.url)), DIST = path.join(WEB, 'dist');
const rules = JSON.parse(await fs.readFile(path.join(WEB, 'firebase.json'), 'utf8')).hosting.headers;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.gz': 'application/gzip', '.txt': 'text/plain; charset=utf-8' };
http.createServer(async (q, r) => {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400); return r.end(); }
  if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(DIST, p)), h = {};
  for (const x of rules) if (x.source === '**' || p.startsWith('/' + x.source.replace('**', ''))) for (const y of x.headers) h[y.key] = y.value;
  try { if (!f.startsWith(DIST + path.sep)) throw 0; const b = await fs.readFile(f); r.writeHead(200, { ...h, 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404, { ...h, 'Content-Type': 'text/html; charset=utf-8' }); r.end(await fs.readFile(path.join(DIST, '404.html')).catch(() => '')); }
}).listen(4900, '127.0.0.1', () => console.log('http://localhost:4900'));
