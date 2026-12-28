/**
 * Takes the pictures of the projects from their live sites: node tools/projects/shots.mjs [id ...]
 * A story moves on with the scroll, so every picture is a place on the page, from 0 (top) to 1 (end). Needs Chrome.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const SHOTS = {
  suto: ['suto-gules', 0, 0.1, 0.7],
  dotola: ['dotola', 0, 0.306, 0.8125],
  spark: ['spark-beige-omega', 0, 0.46, 0.7],
  hirok: ['hirok-lilac', 0, 0.7, 0.82],
  'beyond-the-sky': ['beyond-the-sky-theta', 0, 0.34, 0.94],
  rickshaw: ['rickshaw-eight', 0, 0.7, 0.22],
  fota: ['fota-rho', 0, 0.58, 0.94],
  blink: ['blink-xi-five', 0.58, 0.7, 0.94],
  prohor: ['prohor-psi', 0, 0.34, 0.94],
  'last-tree': ['the-last-tree-umber', 0, 0.34, 0.82],
  pizza: ['pizza-two-ruddy', 0, 0.7, 0.34],
  roop: ['roop-makeup', 0, 0.6, 0.93],
  chumuk: ['chumuk-six', 0, 0.28, 0.7],
  burger: ['burger-lemon-eight', 0, 0.34, 0.82],
  heft: ['heft-gym', 0, 0.22, 0.46],
};
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const profile = mkdtempSync(join(tmpdir(), 'shots-'));
const flags = ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', 'about:blank'];
const chrome = spawn(CHROME, flags, { stdio: 'ignore' });
let page;
while (!page) {
  await wait(300);
  page = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((all) => all.find((one) => one.type === 'page')).catch(() => null);
}
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((open) => (socket.onopen = open));
const waiting = new Map();
socket.onmessage = ({ data }) => {
  const { id, result } = JSON.parse(data);
  waiting.get(id)?.(result);
  waiting.delete(id);
};
let last = 0;
const send = (method, params = {}) =>
  new Promise((done) => {
    waiting.set(++last, done);
    socket.send(JSON.stringify({ id: last, method, params }));
  });
const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHOTS)) {
  const [site, ...places] = SHOTS[id];
  await send('Page.navigate', { url: `https://${site}.vercel.app/` });
  for (let i = 0; i < 60 && !(await run('document.readyState === "complete" && document.documentElement.scrollHeight > innerHeight * 3')); i++) await wait(700);
  // The scenes are made ready behind a curtain
  await wait(14000);
  for (const [i, place] of places.entries()) {
    await run(`scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * ${place})`);
    // Some stories load the next room only now
    await wait(14000);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await sharp(Buffer.from(data, 'base64')).webp({ quality: 84 }).toFile(`public/projects/${id}-${i + 1}.webp`);
  }
  console.log(id);
}
chrome.kill();
await wait(800);
rmSync(profile, { recursive: true, force: true });
process.exit();
