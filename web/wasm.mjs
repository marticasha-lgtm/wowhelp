// Builds the browser simulator for one release of WoWSims Forever. Run: node web/wasm.mjs <work folder>
// Needs Go and git on the PATH. Uses the version that the PC simulator in engine/ already passed its checks with.
import fs from 'node:fs/promises'; import { existsSync } from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const WEB = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(WEB), OUT = path.join(WEB, 'sim'), work = path.resolve(process.argv[2] || path.join(ROOT, 'work'));
const tag = JSON.parse(await fs.readFile(path.join(ROOT, 'engine', 'state.json'), 'utf8').catch(() => '{}')).tag, have = JSON.parse(await fs.readFile(path.join(OUT, 'version.json'), 'utf8').catch(() => '{}')).tag;
if (!tag) { console.log('новият симулатор не се изтегли, остава ' + have); process.exit(have ? 0 : 1); }
if (!/^v[\d.]+$/.test(tag)) throw new Error('странна версия'); if (tag === have && existsSync(path.join(OUT, 'lib.wasm.gz')) && !process.argv.includes('--force')) { console.log('симулаторът е нов: ' + tag); process.exit(); }
process.on('uncaughtException', e => { console.log('новият симулатор не се сглоби: ' + e.message + '. Остава ' + have); process.exit(have ? 0 : 1); });
await fs.mkdir(work, { recursive: true }); await fs.mkdir(OUT, { recursive: true }); const src = path.join(work, 'src-' + tag), bin = path.join(work, 'bin');
const env = { ...process.env, GOBIN: bin, PATH: bin + path.delimiter + process.env.PATH }, sh = (c, a, e = {}) => execFileSync(c, a, { cwd: src, env: { ...env, ...e }, stdio: 'inherit' });
if (!existsSync(src)) execFileSync('git', ['clone', '--depth', '1', '--branch', tag, 'https://github.com/wowsims/forever', src], { stdio: 'inherit' });
const pb = (await fs.readFile(path.join(src, 'go.mod'), 'utf8')).match(/google\.golang\.org\/protobuf (v[\d.]+)/)[1];
sh('go', ['install', 'google.golang.org/protobuf/cmd/protoc-gen-go@' + pb]); sh('go', ['install', 'github.com/bufbuild/buf/cmd/buf@v1.76.0']);
await fs.writeFile(path.join(work, 'gen.yaml'), 'version: v2\nplugins:\n  - local: protoc-gen-go\n    out: sim/core\n    opt: ["Mgoogle/protobuf/descriptor.proto=google.golang.org/protobuf/types/descriptorpb"]\n');
sh(path.join(bin, process.platform === 'win32' ? 'buf.exe' : 'buf'), ['generate', '--template', path.join(work, 'gen.yaml')]);
const wasm = path.join(work, 'lib.wasm'); sh('go', ['build', '--tags=with_db', '-trimpath', '-ldflags', '-w -s', '-o', wasm, './sim/wasm/'], { GOOS: 'js', GOARCH: 'wasm', GOBIN: '' });
const goroot = execFileSync('go', ['env', 'GOROOT'], { cwd: src, env }).toString().trim();
const gz = zlib.gzipSync(await fs.readFile(wasm), { level: 9 });
// the licence of everything inside the file
const mods = execFileSync('go', ['list', '-deps', '-tags=with_db', '-f', '{{with .Module}}{{.Path}}|{{.Dir}}{{end}}', './sim/wasm/'], { cwd: src, env: { ...env, GOOS: 'js', GOARCH: 'wasm', GOBIN: '' } }).toString().split(/\r?\n/).filter(Boolean);
let lic = '';
for (const [n, d] of [['Go', goroot], ...[...new Set(mods)].map(x => x.split('|'))]) { const f = (await fs.readdir(d)).find(x => /^(licen[cs]e|copying)/i.test(x)); if (!f) throw new Error('няма лиценз: ' + n); lic += `===== ${n} =====\n\n${await fs.readFile(path.join(d, f), 'utf8')}\n\n`; }
// everything is ready: only now replace the old version
await fs.writeFile(path.join(OUT, 'lib.wasm.gz'), gz); await fs.writeFile(path.join(OUT, 'THIRD-PARTY.txt'), lic);
await fs.copyFile(path.join(goroot, 'lib', 'wasm', 'wasm_exec.js'), path.join(OUT, 'wasm_exec.js'));
for (const f of ['presets', 'items', 'names', 'heals']) await fs.copyFile(path.join(ROOT, 'engine', tag, f + '.json'), path.join(OUT, f + '.json'));
await fs.writeFile(path.join(OUT, 'version.json'), JSON.stringify({ tag })); console.log('готово: ' + tag);
