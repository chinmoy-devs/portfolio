// Renders the film of the room (room.js) to public/film. A frame is about 3% larger than what the player
// shows, which leaves room to move it between two frames. Needs Chrome and a folder with `npm i three@0.188.0`
// and font.json (a three.js typeface of the letters in the room).
//
//   GPU=gl node tools/film/render.mjs <folder> <wide|tall> <frames>                  the scroll film (300 and 240 frames)
//   GPU=gl CLIP=all MAKE=1 node tools/film/render.mjs <folder> <wide|tall> <frames>  the clips that play on a click,
//                                                       and the outlines in src/data/room-spots.json
//
//   GPU=gl IDLE=1 node tools/film/render.mjs <folder> <wide|tall> <frames>           what goes on in the room meanwhile
//   GPU=gl SPRITE=1 node tools/film/render.mjs <folder> wide 300                     the robot that leads the way
//
// NIGHT=1 in front of either makes the version for the dark theme.
//
// Previews go to the folder: a list of frames as the last argument (0,40,80) or CLIP=mug,lamp without MAKE,
// then a list of moments (0 to 1 is the opening, 1 to 2 the part that repeats) and a scale (0.35).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

/** Writes a file. While somebody reads it that does not work, so it tries again. */
const save = (file, data) => {
  for (let i = 0; ; i++) {
    try {
      return writeFileSync(file, data);
    } catch (error) {
      if (i > 1200) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
};
const root = join(import.meta.dirname, '../..');
const sharp = createRequire(join(root, 'package.json'))('sharp');
const [, , work, shape, count, list, scale = '1'] = process.argv;
const FRAMES = +count;
const name = process.env.SCENE ?? 'room';
const night = !!process.env.NIGHT;
const prefix = night ? `${name}-night` : name;
const [w, h] = (shape === 'tall' ? [880, 1564] : [1984, 1116]).map((v) => Math.round(v * +scale));
const picks = list ? list.split(',').map(Number) : null;

const photo = await sharp(join(import.meta.dirname, 'portrait.webp')).png().toBuffer();
/** The robot that leads the way, made by SPRITE=1. */
const leader = join(root, `public/robots/room${night ? '-night' : ''}.webp`);
const robot = await sharp(readFileSync(existsSync(leader) ? leader : join(root, 'public/robots/blue-1.webp'))).png().toBuffer();
const page = readFileSync(join(import.meta.dirname, 'scene.html'), 'utf8').replace('/scene.js', `/${name}.js`);
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const type = path.endsWith('.html') ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'image/png';
  try {
    const body =
      path === '/photo.png' ? photo
      : path === '/robot.png' ? robot
      : path === '/scene.html' ? page
      : path === '/font.json' ? readFileSync(join(work, 'font.json'))
      : path.startsWith('/three/') ? readFileSync(join(work, 'node_modules', path))
      : path.startsWith('/public/') ? readFileSync(join(root, path))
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
const profile = mkdtempSync(join(work, 'render-'));
const port = 9500 + (process.pid % 400);
const chrome = spawn(
  exe,
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', ...(process.env.GPU ? [`--use-angle=${process.env.GPU}`, '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--disable-gpu-watchdog', 'about:blank'],
  { stdio: 'ignore' }
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** The light copy of a film (small.mjs) is made while the next one is drawn. */
const copies = [];
const gone = () => (console.log('Error: the browser of the render is gone'), process.exit(2));
chrome.on('exit', gone);
process.on('uncaughtException', (error) => {
  console.log('Error:', error.message);
  chrome.off('exit', gone);
  chrome.kill();
  process.exit(1);
});
const quit = async (message, code = 0) => {
  chrome.off('exit', gone);
  await Promise.all(copies);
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
  if (msg.id) {
    // Forgotten at once: an answer can be a whole picture
    waiting.get(msg.id)(msg.result);
    waiting.delete(msg.id);
  }
  else if (msg.method === 'Runtime.exceptionThrown') quit(JSON.stringify(msg.params.exceptionDetails).slice(0, 900), 1);
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log(msg.params.args.map((a) => a.value).join(' ').slice(0, 700));
};
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/scene.html?w=${w}&h=${h}&over=${process.env.OVER ?? 1}&night=${night ? 1 : 0}` });
for (let i = 0; i < 100 && !(await run('!!window.ready')); i++) await wait(400);
console.log(shape, w, h, JSON.stringify(await run('window.ready')));

console.log(await run("(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; })()"));
const started = Date.now();
// The start moves fast and gets most of the frames, the portrait stands almost still
const STOP = 0.15;
const share = [[0, 0], [STOP, Math.round(0.17 * (FRAMES - 1)) / (FRAMES - 1)], [0.52, 0.65], [0.79, 0.85], [0.845, 0.88], [1, 1]];
const timeOf = (k) => {
  const i = share.findIndex(([, to], n) => n > 0 && k <= to);
  const [[t0, k0], [t1, k1]] = [share[i - 1], share[i]];
  return +(t0 + ((t1 - t0) * (k - k0)) / (k1 - k0)).toFixed(5);
};
const times = Array.from({ length: FRAMES }, (_, i) => timeOf(i / (FRAMES - 1)));
const grab = async (i, robot = false) => Buffer.from(await run(`picture(${times[i]}, ${robot})`), 'base64');

/** The size of the head, the head as JSON, then the parts. */
const write = (file, head, parts) => {
  const json = Buffer.from(JSON.stringify(head));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(json.length, 0);
  mkdirSync(join(root, 'public/film'), { recursive: true });
  save(join(root, 'public/film', file), Buffer.concat([size, json, ...parts]));
  if (!file.includes('-idle-')) copies.push(new Promise((done) => spawn(process.execPath, [join(import.meta.dirname, 'small.mjs'), file], { stdio: 'inherit' }).on('exit', done)));
  console.log(file, 'MB', (parts.reduce((sum, part) => sum + part.length, 0) / 1e6).toFixed(2), Math.round((Date.now() - started) / 1000) + 's');
};
/** Packs a picture. Small bright letters and thin edges stay sharp; dark pictures lose detail first, so they get more. */
const pack = (picture, quality) => picture.sharpen({ sigma: 0.6, m1: 0.7, m2: 1.2 }).webp({ quality: quality + (night ? 6 : 0), effort: 4, smartSubsample: true }).toBuffer();
/** Where the hands of the clock go in every frame. */
const clockAt = async (list) => {
  const found = [];
  for (const t of list) found.push(await run(`clockAt(${t})`));
  return found;
};
/** The view from the window that is in the pictures: a film of another one is made again (REST=1 leaves what is done). */
const VIEW = 2;
const open = (file) => {
  const data = readFileSync(join(root, 'public/film', file));
  const start = 4 + data.readUInt32LE(0);
  const head = JSON.parse(data.subarray(4, start));
  const parts = [];
  let at = start;
  (head.order ?? head.sizes.map((_, i) => i)).forEach((i, k) => (parts[i] = data.subarray(at, (at += head.sizes[k]))));
  return { head, parts };
};
const isDone = (file) => {
  const [path, light] = [file, file.replace('.film', '-small.film')].map((v) => join(root, 'public/film', v));
  return existsSync(path) && (file.includes('-idle-') || (existsSync(light) && statSync(light).mtimeMs >= statSync(path).mtimeMs - 1000)) && open(file).head.view === VIEW;
};
/** REUSE=<time>: of a film made after that time only the frames that show the window are drawn again. */
const former = (file) => {
  const path = join(root, 'public/film', file);
  return process.env.REUSE && existsSync(path) && statSync(path).mtimeMs > Date.parse(process.env.REUSE) ? open(file) : null;
};
const grabAt = async (t) => Buffer.from(await run(`picture(${t})`), 'base64');

const whole = `${prefix}${process.env.IDLE ? '-idle' : ''}-${shape}.film`;
if (process.env.REST && !process.env.SPRITE && !process.env.CLIP && process.argv.length < 6 && isDone(whole)) await quit(`${whole} is there`);

if (process.env.SPRITE) {
  // The robot on black and on grey: what the ground shines through is how clear he is there
  const [dark, pale] = await Promise.all([0, 0.4].map(async (v) => Buffer.from(await run(`sprite(${v})`), 'base64'))).then((list) => Promise.all(list.map((png) => sharp(png).removeAlpha().raw().toBuffer())));
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const solid = Math.min(1, Math.max(0, 1 - (pale[i * 3 + 1] - dark[i * 3 + 1]) / Math.max(1, pale[1] - dark[1])));
    for (let c = 0; c < 3; c++) out[i * 4 + c] = solid ? Math.min(255, dark[i * 3 + c] / solid) : 0;
    out[i * 4 + 3] = solid < 0.03 ? 0 : solid * 255;
  }
  const cut = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).trim({ background: '#00000000', threshold: 1 }).png().toBuffer();
  save(leader, await sharp(cut).resize(760, 760, { fit: 'contain', background: '#00000000' }).modulate({ brightness: night ? 1.4 : 1 }).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toBuffer());
  console.log(leader);
} else if (process.env.IDLE) {
  // What goes on while the film stands still: only the pieces of the picture that change, side by side in one picture
  const LOOP = 96;
  const shots = [];
  const total = Number(process.env.IDLE) > 1 ? Number(process.env.IDLE) : LOOP;
  for (let i = 0; i < total; i++) {
    await run(`setIdle(${i / total})`);
    const png = await grabAt(STOP);
    if (process.env.KEEP) writeFileSync(join(work, `idle-${shape}-${i}.png`), png);
    shots.push(await sharp(png).removeAlpha().raw().toBuffer());
  }
  const CELL = 8;
  const [across, down] = [Math.ceil(w / CELL), Math.ceil(h / CELL)];
  const busy = new Uint8Array(across * down);
  for (const other of shots)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 3;
        if (Math.abs(other[k] - shots[0][k]) + Math.abs(other[k + 1] - shots[0][k + 1]) + Math.abs(other[k + 2] - shots[0][k + 2]) > 34) busy[Math.floor(y / CELL) * across + Math.floor(x / CELL)] = 1;
      }
  // Cells that touch, or almost, belong together
  const boxes = [];
  const seen = new Uint8Array(across * down);
  for (let i = 0; i < busy.length; i++) {
    if (!busy[i] || seen[i]) continue;
    const todo = [i];
    seen[i] = 1;
    let [x0, y0, x1, y1] = [across, down, 0, 0];
    while (todo.length) {
      const at = todo.pop();
      const [x, y] = [at % across, Math.floor(at / across)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      for (let v = Math.max(0, y - 2); v <= Math.min(down - 1, y + 2); v++)
        for (let u = Math.max(0, x - 2); u <= Math.min(across - 1, x + 2); u++) if (busy[v * across + u] && !seen[v * across + u]) (seen[v * across + u] = 1, todo.push(v * across + u));
    }
    boxes.push([Math.max(0, x0 * CELL - 4), Math.max(0, y0 * CELL - 4), Math.min(w, (x1 + 1) * CELL + 4), Math.min(h, (y1 + 1) * CELL + 4)]);
  }
  for (let again = true; again; ) {
    again = false;
    for (let a = 0; a < boxes.length; a++)
      for (let b = a + 1; b < boxes.length; b++) {
        const [p, q] = [boxes[a], boxes[b]];
        if (p[0] > q[2] || q[0] > p[2] || p[1] > q[3] || q[1] > p[3]) continue;
        boxes[a] = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])];
        boxes.splice(b--, 1);
        again = true;
      }
  }
  // Rows of pieces, the tallest first
  boxes.sort((a, b) => b[3] - b[1] - (a[3] - a[1]));
  const wide = Math.max(...boxes.map(([a, , b]) => b - a), Math.ceil(Math.sqrt(boxes.reduce((sum, [a, b, c, d]) => sum + (c - a) * (d - b), 0)) * 1.25));
  let [left, top, row] = [0, 0, 0];
  const pieces = boxes.map(([a, b, c, d]) => {
    if (left + c - a > wide) [left, top, row] = [0, top + row + 4, 0];
    const piece = [a, b, c - a, d - b, left, top];
    left += c - a + 4;
    row = Math.max(row, d - b);
    return piece;
  });
  const high = top + row;
  const parts = await Promise.all(
    shots.map(async (data) => {
      const cut = await Promise.all(pieces.map(async ([x, y, width, height, u, v]) => ({ input: await sharp(data, { raw: { width: w, height: h, channels: 3 } }).extract({ left: x, top: y, width, height }).png({ compressionLevel: 1 }).toBuffer(), left: u, top: v })));
      return pack(sharp(await sharp({ create: { width: wide, height: high, channels: 3, background: '#223' } }).composite(cut).png({ compressionLevel: 1 }).toBuffer()), 62);
    })
  );
  console.log('pieces', pieces.length, 'sheet', wide, high);
  if (total === LOOP) write(`${prefix}-idle-${shape}.film`, { view: VIEW, width: w, height: h, frame: times.indexOf(STOP), pieces, sizes: parts.map((part) => part.length) }, parts);
  else writeFileSync(join(work, `idle-${shape}.webp`), parts[1]);
} else if (process.env.CLIP && process.env.MAKE) {
  // What happens on a click: the flight to the thing, then the camera stands still. From there on
  // only the piece of the picture that changes is kept, on top of the frame that ends the opening.
  const [FLY, OPEN] = [26, 36];
  // Here something moves too fast to be mixed from two frames: twice as many frames, shown as they are
  const FAST = ['books', 'window', 'pc', 'clock'];
  if (process.env.CLIP === 'all' && +scale === 1) {
    const file = join(root, 'src/data/room-spots.json');
    const all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    all[shape] = await run('spots()');
    save(file, JSON.stringify(all));
  }
  for (const clip of process.env.CLIP === 'all' ? await run('clips') : process.env.CLIP.split(',')) {
    const file = `${prefix}-${clip}-${shape}.film`;
    if (process.env.REST && !process.env.ANEW?.split(',').includes(clip) && isDone(file)) {
      console.log(clip, 'is there');
      continue;
    }
    const fast = FAST.includes(clip);
    const LOOP = fast ? 48 : 24;
    await run(`setClip('${clip}')`);
    const old = former(file);
    if (old && (old.parts.length !== OPEN + LOOP || old.head.width !== w)) throw new Error('The old clip has other frames');
    const times = Array.from({ length: OPEN + LOOP }, (_, i) => +(i <= OPEN ? i / OPEN : 1 + (i - OPEN) / LOOP).toFixed(5));
    const flight = [];
    const still = [];
    // The camera stands still from FLY on: what is there without the window can stay
    const stay = old && !(await run(`showsWindow(${times[OPEN]})`)) && !process.env.ANEW?.split(',').includes(clip);
    let drawn = 0;
    for (const [i, t] of times.entries()) {
      if (stay && (i >= FLY || !(await run(`showsWindow(${t})`)))) {
        if (i < FLY) flight.push(old.parts[i]);
        continue;
      }
      drawn++;
      const png = await grabAt(t);
      if (i >= FLY) still.push(sharp(png).removeAlpha().raw().toBuffer());
      // In the middle of the flight everything rushes past
      else if (i > 2 && i < 17) flight.push(pack(sharp(png).resize(Math.round(w * 0.8)), 46));
      else flight.push(pack(sharp(png), i ? 56 : 80));
    }
    const pixels = await Promise.all(still);
    let [patch, pieces] = [old?.head.patch, old?.parts.slice(FLY)];
    if (!stay) {
    const base = pixels[OPEN - FLY];
    let [x0, y0, x1, y1] = [w, h, 0, 0];
    for (const other of pixels)
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          const k = (y * w + x) * 3;
          if (Math.abs(other[k] - base[k]) + Math.abs(other[k + 1] - base[k + 1]) + Math.abs(other[k + 2] - base[k + 2]) < 40) continue;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    const left = Math.max(0, x0 - 6);
    const top = Math.max(0, y0 - 6);
    patch = [left, top, Math.min(w, x1 + 8) - left, Math.min(h, y1 + 8) - top];
    const raw = { raw: { width: w, height: h, channels: 3 } };
    pieces = pixels.map((data, k) =>
      k === OPEN - FLY
        ? pack(sharp(data, raw), 82)
        : pack(sharp(data, raw).extract({ left, top, width: patch[2], height: patch[3] }), fast ? 56 : 64)
    );
    }
    const moves = [];
    for (let i = 0; i < FLY - 1; i++) moves.push(await run(`motion(${times[i]}, ${times[i + 1]})`));
    const robot = [];
    for (const t of times) robot.push(await run(`robotAt(${t})`));
    const parts = [...(await Promise.all(flight)), ...(await Promise.all(pieces))];
    write(file, { view: VIEW, width: w, height: h, fly: FLY, open: OPEN, fast, patch, moves, robot, clock: await clockAt(times), sizes: parts.map((part) => part.length) }, parts);
    console.log(clip, 'patch', patch.join(' '), 'drawn', drawn);
  }
} else if (process.env.CLIP) {
  // Preview: some moments of some clips
  const cells = [];
  const names = process.env.CLIP === 'all' ? await run('clips') : process.env.CLIP.split(',');
  const at = (list ?? '0.35,0.6,1,1.5').split(',').map(Number);
  const [tw, th] = shape === 'tall' ? [230, 409] : process.env.BIG ? [990, 557] : [474, 267];
  const per = shape === 'tall' ? 8 : process.env.BIG ? 2 : 4;
  for (const clip of names) {
    const from = Date.now();
    await run(`setClip('${clip}')`);
    for (const t of at) cells.push(await sharp(Buffer.from(await run(`picture(${t}, true)`), 'base64')).resize(tw, th).toBuffer());
    console.log(clip, Date.now() - from, 'ms');
  }
  await sharp({ create: { width: per * (tw + 6), height: Math.ceil(cells.length / per) * (th + 6), channels: 3, background: '#777' } })
    .composite(cells.map((input, k) => ({ input, left: (k % per) * (tw + 6) + 3, top: Math.floor(k / per) * (th + 6) + 3 })))
    .jpeg({ quality: 84 })
    .toFile(join(work, `clips-${shape}.jpg`));
} else if (picks) {
  const tw = shape === 'tall' ? 230 : 474;
  const th = shape === 'tall' ? 409 : 267;
  const per = shape === 'tall' ? 8 : 4;
  const cells = [];
  for (const i of picks) {
    const from = Date.now();
    const png = await grab(i, true);
    if (process.env.KEEP) writeFileSync(join(work, `${name}-${shape}-${i}.png`), png);
    cells.push(await sharp(png).resize(tw, th).toBuffer());
    console.log(shape, i, Date.now() - from, 'ms');
  }
  await sharp({ create: { width: per * (tw + 6), height: Math.ceil(cells.length / per) * (th + 6), channels: 3, background: '#777' } })
    .composite(cells.map((input, k) => ({ input, left: (k % per) * (tw + 6) + 3, top: Math.floor(k / per) * (th + 6) + 3 })))
    .jpeg({ quality: 84 })
    .toFile(join(work, `sheet-${name}-${shape}.jpg`));
} else {
  // Every 8th frame comes first in the file, then the ones in between, so the whole
  // film can be scrolled long before all of it has arrived
  const order = [];
  for (const [first, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let i = first; i < FRAMES; i += step) order.push(i);
  // Where the film stands still people have time to look: the room, and the portrait
  const encode = (png, t) => pack(sharp(png), t === STOP ? 84 : t > 0.78 && t < 0.846 ? 74 : 56);
  // FROM=0.5 takes the frames before that moment out of the film that is there already
  const parts = [];
  if (process.env.FROM) {
    const old = readFileSync(join(root, 'public/film', `${prefix}-${shape}.film`));
    const start = 4 + old.readUInt32LE(0);
    const head = JSON.parse(old.subarray(4, start));
    if (head.width !== w || JSON.stringify(head.times) !== JSON.stringify(times)) throw new Error('The old film has other frames');
    let at = start;
    head.order.forEach((i, k) => {
      if (times[i] < +process.env.FROM) parts[i] = old.subarray(at, at + head.sizes[k]);
      at += head.sizes[k];
    });
  }
  const old = former(`${prefix}-${shape}.film`);
  if (old && JSON.stringify(old.head.times) !== JSON.stringify(times)) throw new Error('The old film has other frames');
  // The next frame is drawn while the one before it is packed
  for (let i = parts.length; i < FRAMES; i++) {
    if (old && !(await run(`showsWindow(${times[i]})`))) {
      parts.push(old.parts[i]);
      continue;
    }
    const png = await grab(i);
    await parts[i - 1];
    parts.push(encode(png, times[i]));
    if (i % 20 === 0) console.log(shape, i, Math.round((Date.now() - started) / 1000) + 's');
  }
  for (let i = 0; i < FRAMES; i++) parts[i] = await parts[i];
  const moves = [];
  for (let i = 0; i < FRAMES - 1; i++) moves.push(await run(`motion(${times[i]}, ${times[i + 1]})`));
  const robot = [];
  for (const t of times) robot.push(await run(`robotAt(${t})`));
  write(`${prefix}-${shape}.film`, { view: VIEW, width: w, height: h, times, moves, robot, clock: await clockAt(times), order, sizes: order.map((i) => parts[i].length) }, order.map((i) => parts[i]));
}
quit(`${shape} done in ${Math.round((Date.now() - started) / 1000)}s`);
