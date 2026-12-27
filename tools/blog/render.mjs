// Makes the pictures of the articles in public/blog: the covers in 3D (covers.js) and the figures (figures.html).
// Needs Chrome and a folder with `npm i three@0.188.0`:
//
//   node tools/blog/render.mjs <folder> [names of covers and figures, all without]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const here = import.meta.dirname;
const root = join(here, '../..');
const sharp = createRequire(join(root, 'package.json'))('sharp');
const [, , work, ...wanted] = process.argv;
const out = process.env.OUT ?? join(root, 'public/blog');
mkdirSync(out, { recursive: true });

const TYPES = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.startsWith('/three/') ? join(work, 'node_modules', path) : path.startsWith('/public/') ? join(root, path) : join(here, path);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const profile = mkdtempSync(join(work, 'blog-'));
const port = 9900 + (process.pid % 90);
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank'],
  { stdio: 'ignore' }
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
  if (msg.id) {
    waiting.get(msg.id)(msg.result);
    waiting.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') console.log('Error:', JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log(msg.params.args.map((a) => a.value).join(' ').slice(0, 600));
};
const cmd = (method, params = {}) => new Promise((r) => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });

for (const [page, all] of [['covers', 'window.names'], ['figures', 'window.names']]) {
  await cmd('Page.navigate', { url: `${base}/${page}.html` });
  for (let i = 0; i < 100 && !(await run('!!window.ready')); i++) await wait(200);
  for (const name of (await run(all)) ?? []) {
    if (wanted.length && !wanted.includes(name)) continue;
    const drawn = await run(`window.draw(${JSON.stringify(name)})`);
    const shot = drawn ? drawn.split(',')[1] : (await cmd('Page.captureScreenshot', { format: 'png' })).data;
    const share = name === 'share';
    const picture = sharp(Buffer.from(shot, 'base64'));
    if (share) picture.resize(1200, 630);
    const { size } = await picture.webp({ quality: 88, effort: 5 }).toFile(share ? join(root, 'public/share.webp') : join(out, `${name}.webp`));
    console.log(name, `${Math.round(size / 1000)} KB`);
  }
}
ws.close();
chrome.kill();
server.close();
await wait(600);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit();
