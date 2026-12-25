// Makes the view from the window (view.js): the sky, and the town in front of it, by day or by night.
//   [NIGHT=1] node tools/film/view.mjs <folder with node_modules/three> [looks] [width]
// Writes tools/film/view/<day|night>-<sky|town>.webp, or preview pictures to the folder when a width is given.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const sharp = createRequire(join(import.meta.dirname, '../../package.json'))('sharp');
const [, , work, looks = '220', width] = process.argv;
const W = +(width ?? 2048);
const H = Math.round((W * 1.85) / 2.05 / 4) * 4;
const time = process.env.NIGHT ? 'night' : 'day';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const page = '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/view.js"></script>';
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  try {
    const body = path === '/' ? page : path.startsWith('/three/') ? readFileSync(join(work, 'node_modules', path)) : readFileSync(join(import.meta.dirname, path));
    res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : 'text/javascript' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = mkdtempSync(join(work, 'render-view-'));
const port = 9100 + (process.pid % 300);
const chrome = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog', 'about:blank'], { stdio: 'ignore' });
const quit = async (message, code = 0) => {
  console.log(message);
  chrome.kill();
  server.close();
  await wait(600);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(code);
};
let tab;
for (let i = 0; i < 50 && !tab; i++) {
  await wait(300);
  tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id) (waiting.get(msg.id)(msg.result), waiting.delete(msg.id));
  else if (msg.method === 'Runtime.exceptionThrown') quit(JSON.stringify(msg.params.exceptionDetails).slice(0, 900), 1);
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log(msg.params.args.map((a) => a.value).join(' ').slice(0, 900));
};
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?w=${W}&h=${H}&night=${time === 'night' ? 1 : 0}` });
for (let i = 0; i < 150 && !(await run('!!window.ready')); i++) await wait(300);
const from = Date.now();
const took = () => Math.round((Date.now() - from) / 1000) + 's';
const picture = async (name) => sharp(Buffer.from(await run(name), 'base64'), { raw: { width: W, height: H, channels: 4 } }).flip();
const sky = await (await picture('skyPicture()')).removeAlpha().png().toBuffer();
console.log('sky', took());
for (let i = 0; i < +looks; i += 20) await run(`town(${Math.min(20, +looks - i)})`);
const town = await (await picture('townPicture()')).png().toBuffer();
console.log('town', took());
if (width) {
  writeFileSync(join(work, `view-${time}.png`), await sharp(sky).composite([{ input: town }]).png().toBuffer());
} else {
  const folder = join(import.meta.dirname, 'view');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${time}-sky.webp`), await sharp(sky).webp({ quality: 92 }).toBuffer());
  // Where nothing of the town is, its picture has the colour of the sky: no dark rim when it is seen smaller
  const [over, under] = await Promise.all([sharp(town).raw().toBuffer(), sharp(sky).raw().toBuffer()]);
  for (let i = 0; i < W * H; i++) if (over[i * 4 + 3] < 8) under.copy(over, i * 4, i * 3, i * 3 + 3);
  writeFileSync(join(folder, `${time}-town.webp`), await sharp(over, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 100, exact: true }).toBuffer());
}
quit(`view ${time} done in ${took()}`);
