// Renders the scroll film to public/film. A frame is about 3% larger than what the player shows,
// which leaves room to move it between two frames. Needs Chrome and a folder with `npm i three@0.188.0`.
// node tools/film/render.mjs <folder with node_modules/three> <wide|tall> <frames> [first,second,...]
// A list of frames writes a contact sheet to that folder instead of the film.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const root = join(import.meta.dirname, '../..');
const sharp = createRequire(join(root, 'package.json'))('sharp');
const [, , work, shape, count, list, scale = '1'] = process.argv;
const FRAMES = +count;
const [w, h] = (shape === 'tall' ? [752, 1336] : [1984, 1116]).map((v) => Math.round(v * +scale));
const picks = list ? list.split(',').map(Number) : null;

const portrait = await sharp(join(root, 'public/hero-image/chinmoy-blue.webp'))
  .extract({ left: 20, top: 0, width: 620, height: 600 })
  .resize(186, 180)
  .png()
  .toBuffer();
const photo = await sharp(join(root, 'public/hero-image/chinmoy-blue.webp'))
  .extract({ left: 20, top: 0, width: 620, height: 600 })
  .resize(1240, 1200, { kernel: 'lanczos3' })
  .sharpen({ sigma: 1.1, m1: 0.6, m2: 1.6 })
  .png()
  .toBuffer();
const robot = await sharp(join(root, 'public/robots/blue-1.webp')).resize(640).png().toBuffer();
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const type = path.endsWith('.html') ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'image/png';
  try {
    const body =
      path === '/portrait.png' ? portrait
      : path === '/photo.png' ? photo
      : path === '/robot.png' ? robot
      : path.startsWith('/three/') ? readFileSync(join(work, 'node_modules', path))
      : readFileSync(join(import.meta.dirname, path));
    res.writeHead(200, { 'content-type': type }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));

const exe = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
const profile = mkdtempSync(join(work, 'prof-'));
const port = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(
  exe,
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'],
  { stdio: 'ignore' }
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
  if (msg.id) waiting.get(msg.id)(msg.result);
  else if (msg.method === 'Runtime.exceptionThrown') quit(JSON.stringify(msg.params.exceptionDetails).slice(0, 900), 1);
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log(msg.params.args.map((a) => a.value).join(' ').slice(0, 700));
};
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/scene.html?w=${w}&h=${h}&over=${process.env.OVER ?? 1}` });
for (let i = 0; i < 100 && !(await run('!!window.ready')); i++) await wait(400);
console.log(shape, w, h, JSON.stringify(await run('window.ready')));

const started = Date.now();
// The tunnel moves fast and gets most of the frames; the cloud and the portrait need fewer
const share = [[0, 0], [0.52, 0.65], [0.79, 0.85], [0.845, 0.88], [1, 1]];
const timeOf = (k) => {
  const i = share.findIndex(([, to], n) => n > 0 && k <= to);
  const [[t0, k0], [t1, k1]] = [share[i - 1], share[i]];
  return +(t0 + ((t1 - t0) * (k - k0)) / (k1 - k0)).toFixed(5);
};
const times = Array.from({ length: FRAMES }, (_, i) => timeOf(i / (FRAMES - 1)));
const grab = async (i, robot = false) => Buffer.from(await run(`picture(${times[i]}, ${robot})`), 'base64');

if (picks) {
  const tw = shape === 'tall' ? 230 : 474;
  const th = shape === 'tall' ? 409 : 267;
  const per = shape === 'tall' ? 8 : 4;
  const cells = [];
  for (const i of picks) cells.push(await sharp(await grab(i, true)).resize(tw, th).toBuffer());
  await sharp({ create: { width: per * (tw + 6), height: Math.ceil(cells.length / per) * (th + 6), channels: 3, background: '#777' } })
    .composite(cells.map((input, k) => ({ input, left: (k % per) * (tw + 6) + 3, top: Math.floor(k / per) * (th + 6) + 3 })))
    .jpeg({ quality: 84 })
    .toFile(join(work, `sheet-${shape}.jpg`));
} else {
  // Every 8th frame comes first in the file, then the ones in between, so the whole
  // film can be scrolled long before all of it has arrived
  const order = [];
  for (const [first, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let i = first; i < FRAMES; i += step) order.push(i);
  const heavy = shape === 'tall' ? 42000 : 62000;
  const parts = [];
  for (let i = 0; i < FRAMES; i++) {
    const png = await grab(i);
    let part = await sharp(png).webp({ quality: 54, effort: 4 }).toBuffer();
    // The loose cloud costs a lot of bytes and is only seen in motion
    if (part.length > heavy) part = await sharp(png).webp({ quality: 34, effort: 4 }).toBuffer();
    parts.push(part);
    if (i % 20 === 0) console.log(shape, i, Math.round((Date.now() - started) / 1000) + 's');
  }
  const moves = [];
  for (let i = 0; i < FRAMES - 1; i++) moves.push(await run(`motion(${times[i]}, ${times[i + 1]})`));
  const robot = [];
  for (const t of times) robot.push(await run(`robotAt(${t})`));
  // The size of the head, the head as JSON, then the frames
  const head = Buffer.from(JSON.stringify({ width: w, height: h, times, moves, robot, order, sizes: order.map((i) => parts[i].length) }));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length, 0);
  mkdirSync(join(root, 'public/film'), { recursive: true });
  writeFileSync(join(root, `public/film/${process.env.NAME ?? shape}.film`), Buffer.concat([size, head, ...order.map((i) => parts[i])]));
  console.log(shape, 'MB', (parts.reduce((sum, part) => sum + part.length, 0) / 1e6).toFixed(2));
}
quit(`${shape} done in ${Math.round((Date.now() - started) / 1000)}s`);
