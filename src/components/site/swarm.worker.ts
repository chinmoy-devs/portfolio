/**
 * Draws the particles of "What I do": one swarm that builds an atom, a database, a rocket and a
 * laptop with a phone, and flies apart on the way from one to the next. Everything is computed and
 * drawn here, pixel by pixel, away from the page's own thread and without WebGL, so it runs the
 * same on a computer without a graphics card.
 */
export type SwarmMessage =
  | { canvas: OffscreenCanvas; tall: boolean; calm: boolean }
  | { width: number; height: number }
  /** -1 is the loose cloud, 0 and up are the shapes. */
  | { position: number }
  | { pointer: [number, number] | null }
  | { burst: [number, number] }
  | { visible: boolean };

type Rgb = [number, number, number];
/** Main colour, light and accent of every shape. */
const COLOURS: Rgb[][] = [
  [[56, 220, 255], [255, 255, 255], [2, 139, 239]],
  [[245, 107, 230], [255, 226, 250], [132, 92, 255]],
  [[255, 70, 92], [255, 240, 236], [255, 170, 40]],
  [[176, 158, 255], [255, 255, 255], [70, 226, 200]],
];
const MAIN = 0;
const LIGHT = 1;
const ACCENT = 2;

/** How a particle moves within its shape. */
const STILL = 0;
const RING = 1;
const HELIX = 2;
const FLAME = 3;
const SIGNAL = 4;

const TAU = Math.PI * 2;
const random = (a = 0, b = 1) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Distance of the camera from the middle of the shape. */
const EYE = 4.2;
const FLOOR = -1.28;

interface Shape {
  kind: Uint8Array;
  colour: Uint8Array;
  /** Place of a still particle, or what its movement needs. */
  a: Float32Array;
  b: Float32Array;
  c: Float32Array;
  d: Float32Array;
  size: Float32Array;
  light: Float32Array;
}
interface Point {
  at: [number, number, number, number?];
  kind?: number;
  colour?: number;
  size?: number;
  light?: number;
}

function build(count: number, make: () => Point): Shape {
  const f = () => new Float32Array(count);
  const shape: Shape = { kind: new Uint8Array(count), colour: new Uint8Array(count), a: f(), b: f(), c: f(), d: f(), size: f(), light: f() };
  for (let i = 0; i < count; i++) {
    const p = make();
    shape.kind[i] = p.kind ?? STILL;
    shape.colour[i] = p.colour ?? MAIN;
    [shape.a[i], shape.b[i], shape.c[i]] = p.at;
    shape.d[i] = p.at[3] ?? 0;
    shape.size[i] = p.size ?? 1;
    shape.light[i] = p.light ?? 1;
  }
  return shape;
}

const onSphere = (r: number): [number, number, number] => {
  const y = random(-1, 1);
  const angle = random(0, TAU);
  const k = Math.sqrt(1 - y * y) * r;
  return [Math.cos(angle) * k, y * r, Math.sin(angle) * k];
};

/* ---------- The shapes. Every particle picks its part by chance, so any share of them still shows the whole. ---------- */

const cloud = (): Point => ({ at: onSphere(random(1.3, 3.4)), colour: Math.random() < 0.2 ? LIGHT : MAIN, light: random(0.3, 0.9) });

const atom = (): Point => {
  const pick = Math.random();
  if (pick < 0.2) return { at: onSphere(0.27 * Math.cbrt(random(0.5, 1))), colour: Math.random() < 0.35 ? LIGHT : MAIN, light: 0.8 };
  if (pick < 0.27) return { at: onSphere(random(0.3, 0.5)), colour: ACCENT, light: 0.7 };
  const ring = Math.floor(random(0, 3));
  // An electron on every ring, with a tail behind it
  if (pick < 0.4) {
    const tail = random() ** 2.2;
    return { at: [ring, ring * 2.1 - tail * 1.5, random(-1, 1) * random() * 0.06 * Math.min(1, 0.35 + tail * 5) * (1 - tail), 0.95], kind: RING, colour: LIGHT, size: 1.7 - tail, light: 1.2 - tail };
  }
  if (pick < 0.94) return { at: [ring, random(0, TAU), random(-1, 1) * random(0, 0.05), 0.16], kind: RING, colour: Math.random() < 0.3 ? ACCENT : MAIN, light: random(0.45, 1) };
  return { at: onSphere(random(1.15, 1.6)), light: 0.5, colour: ACCENT };
};

const database = (): Point => {
  const pick = Math.random();
  const angle = random(0, TAU);
  const level = (Math.floor(random(0, 3)) - 1) * 0.58;
  const R = 0.74;
  const H = 0.2;
  const at = (r: number, y: number): Point['at'] => [Math.cos(angle) * r, level + y, Math.sin(angle) * r];
  if (pick < 0.36) return { at: at(R + random(-0.012, 0.012), (Math.random() < 0.5 ? H : -H) + random(-0.01, 0.01)), light: 1.1 };
  if (pick < 0.56) return { at: at(R, random(-H, H)), colour: ACCENT, light: 0.8 };
  if (pick < 0.74) return { at: at((R * Math.ceil(random(0, 5))) / 5.6, H), light: 0.7 };
  if (pick < 0.79) {
    const lamp = (Math.floor(random(0, 14)) / 14) * TAU + random(-0.03, 0.03);
    return { at: [Math.cos(lamp) * (R + 0.02), level + random(-0.025, 0.025), Math.sin(lamp) * (R + 0.02)], colour: LIGHT, size: 1.4, light: 1.2 };
  }
  // Data that winds around the disks, in two strands
  const strand = Math.random() < 0.5 ? 0 : Math.PI;
  return { at: [strand + random(-0.12, 0.12), random(), random(1.02, 1.1)], kind: HELIX, colour: Math.random() < 0.4 ? LIGHT : ACCENT, size: random(0.8, 1.5) };
};

const TILT = -0.42;
const [tiltCos, tiltSin] = [Math.cos(TILT), Math.sin(TILT)];
const rocket = (): Point => {
  const pick = Math.random();
  const lean = (x: number, y: number, z: number): Point['at'] => [x * tiltCos - y * tiltSin, x * tiltSin + y * tiltCos, z];
  if (pick < 0.27) {
    const colour = Math.random() < 0.45 ? ACCENT : Math.random() < 0.3 ? LIGHT : MAIN;
    return { at: [random(0, TAU), random(), Math.sqrt(random()), 0], kind: FLAME, colour, size: random(0.9, 2.1) };
  }
  if (pick < 0.45) {
    // Three fins
    const turn = (Math.floor(random(0, 3)) / 3) * TAU + 0.5;
    const out = random();
    const edge = Math.random() < 0.45 ? (Math.random() < 0.5 ? 0 : 1) : random();
    const y = -0.72 - out * 0.22 + edge * (0.62 - out * 0.36);
    const r = 0.27 + out * 0.36;
    return { at: lean(Math.cos(turn) * r, y, Math.sin(turn) * r), light: 0.95 };
  }
  if (pick < 0.52) {
    // The window
    const angle = random(0, TAU);
    const r = Math.random() < 0.7 ? 0.125 : random(0, 0.1);
    return { at: lean(Math.cos(angle) * r, 0.32 + Math.sin(angle) * r, 0.31), colour: ACCENT, size: 1.3, light: 1.2 };
  }
  let h = random();
  let angle = random(0, TAU);
  const line = Math.random();
  if (line < 0.35) angle = (Math.floor(random(0, 12)) / 12) * TAU;
  else if (line < 0.6) h = [0, 0.14, 0.7, 0.74][Math.floor(random(0, 4))];
  const r = 0.34 * Math.sin(Math.PI * (0.28 + 0.72 * h)) ** 0.8;
  return { at: lean(Math.cos(angle) * r, -0.72 + h * 1.85, Math.sin(angle) * r), colour: h > 0.72 || h < 0.15 ? MAIN : LIGHT, light: 0.75 };
};

/** Somewhere on the edge (or inside) of a rectangle. */
const edge = (x: number, y: number, w: number, h: number): [number, number] => {
  const k = random(0, 2 * (w + h));
  if (k < w) return [x + k, y];
  if (k < 2 * w) return [x + k - w, y + h];
  return k < 2 * w + h ? [x, y + k - 2 * w] : [x + w, y + k - 2 * w - h];
};
const inside = (x: number, y: number, w: number, h: number): [number, number] => [random(x, x + w), random(y, y + h)];
/** The laptop leaves room for the phone on its right. */
const deskX = (x: number) => x * 0.86 - (tall ? 0.12 : 0.08);
const devices = (): Point => {
  const pick = Math.random();
  // The screen leans back a little
  const screen = ([x, y]: [number, number]): Point['at'] => [deskX(x), -0.52 + y, -0.12 - y * 0.2];
  const phone = ([x, y]: [number, number]): Point['at'] => [x * 0.9 + (tall ? 0.36 : 0.7), -0.62 + y, 0.72 - y * 0.08];
  if (pick < 0.13) return { at: screen(edge(-0.95, 0, 1.9, 1.2)), light: 1.1 };
  if (pick < 0.17) return { at: screen(edge(-0.89, 0.06, 1.78, 1.08)), colour: ACCENT };
  if (pick < 0.23) return { at: screen(inside(-0.83, 1.0, 1.66, 0.07)), light: 0.8 };
  if (pick < 0.35) return { at: screen(inside(-0.83, 0.5, 0.92, 0.42)), colour: ACCENT, light: 0.75 };
  if (pick < 0.41) return { at: screen(inside(0.2, 0.55 + Math.floor(random(0, 4)) * 0.1, 0.62, 0.035)), colour: LIGHT, light: 0.9 };
  if (pick < 0.52) return { at: screen(inside(-0.83 + Math.floor(random(0, 3)) * 0.575, 0.13, 0.5, 0.28)), light: 0.65 };
  if (pick < 0.68) {
    // Keyboard
    const [x, z] = Math.random() < 0.4 ? edge(-1, 0, 2, 0.78) : [-0.82 + Math.floor(random(0, 13)) * 0.128 + random(0, 0.09), 0.1 + Math.floor(random(0, 4)) * 0.1 + random(0, 0.06)];
    return { at: [deskX(x), -0.54, -0.1 + z], light: 0.85 };
  }
  if (pick < 0.78) return { at: phone(edge(0, 0, 0.46, 0.92)), colour: LIGHT, light: 1.1 };
  if (pick < 0.84) return { at: phone(inside(0.05, 0.5, 0.36, 0.33)), colour: ACCENT, light: 0.85 };
  if (pick < 0.91) return { at: phone(inside(0.05, 0.1 + Math.floor(random(0, 3)) * 0.12, 0.36, 0.06)), light: 0.9 };
  return { at: [random(), random(-1, 1), random(-1, 1)], kind: SIGNAL, colour: LIGHT, size: random(0.7, 1.5) };
};

/* ---------- State ---------- */

let context: OffscreenCanvasRenderingContext2D | null = null;
let image: ImageData;
let pixels: Uint32Array;
let back: Uint32Array;
/** How strong the glow behind the shape is, for every pixel. */
let glow: Float32Array;
let [width, height] = [0, 0];
let tall = false;
let calm = false;
let visible = false;
let count = 0;
let ground = 0;
/** Share of the particles that is drawn. Falls on a slow computer. */
let share = 0.6;
let cost = 6;

let shapes: Shape[] = [];
let spread: Float32Array;
let late: Float32Array;
/** x, y, z, light and size of every particle in this frame (and one number spare), then its colour. */
let body: Float32Array;
let hue: Uint32Array;
/** Where the pointer has pushed a particle, and how fast it moves. */
let push: Float32Array;

let wanted = -1;
let position = -1;
let pointer: [number, number] | null = null;
let aim: [number, number] = [0, 0];
const waves: { x: number; y: number; born: number }[] = [];
const tint: Rgb = [0, 0, 0];
let row = 0;
let stale = 8;
let time = 0;
let last = 0;
let running = false;

/** Major and minor axis of the three rings of the atom, five numbers each. */
const rings = new Float64Array(15);
function turnRings() {
  for (let k = 0; k < 3; k++) {
    const angle = Math.PI / 2 + 0.25 + (k * Math.PI) / 3 + time * 0.12;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    rings.set([c, s, -s * 0.36, c * 0.36, 0.93], k * 5);
  }
}

/** x, y, z and light of the particle that `place` was last asked for. Typed, as plain numbers would be slow here. */
const spot = new Float64Array(4);
function set(x: number, y: number, z: number, light: number) {
  spot[0] = x;
  spot[1] = y;
  spot[2] = z;
  spot[3] = light;
}
/** Where particle i of a shape is at the time t. */
function place(shape: Shape, i: number, t: number) {
  const a = shape.a[i];
  const b = shape.b[i];
  const c = shape.c[i];
  const light = shape.light[i];
  const kind = shape.kind[i];
  if (kind === STILL) set(a, b, c, light);
  else if (kind === RING) {
    const o = a * 5;
    const angle = b + t * shape.d[i];
    const u = Math.cos(angle) * (1.12 + c);
    const v = Math.sin(angle) * (1.12 + c);
    set(rings[o] * u + rings[o + 2] * v, rings[o + 1] * u + rings[o + 3] * v + c * 0.4, rings[o + 4] * v, light);
  } else if (kind === HELIX) {
    let h = b + t * 0.1;
    h -= Math.floor(h);
    const angle = a + h * 9 - t * 0.5;
    set(Math.cos(angle) * c, -1.05 + h * 2.1, Math.sin(angle) * c, light * Math.sin(h * Math.PI));
  } else if (kind === FLAME) {
    let life = b + t * 0.8;
    life -= Math.floor(life);
    const r = c * (0.13 + 0.05 * Math.sin(life * 14 - t * 9) + life * life * 0.32);
    const x = Math.cos(a) * r;
    const y = -0.76 - life * 1.15;
    set(x * tiltCos - y * tiltSin, x * tiltSin + y * tiltCos, Math.sin(a) * r, light * (1 - life) * 1.3);
  } else {
    let p = a + t * 0.22;
    p -= Math.floor(p);
    const lift = Math.sin(p * Math.PI);
    set(-0.4 + p * (tall ? 1 : 1.35) + b * 0.03, 0.35 + lift * 0.72 - p * 0.3 + c * 0.03, -0.2 + p * 0.85, light * lift);
  }
}

/** Adds a colour (0xBBGGRR), times w / 256, to pixel o. The three channels are added in one go and stop at full. */
function add(pixels: Uint32Array, o: number, colour: number, w: number) {
  const d = pixels[o];
  let rb = (d & 0xff00ff) + ((((colour & 0xff00ff) * w) >>> 8) & 0xff00ff);
  const over = rb & 0x1000100;
  rb = (rb | (over - (over >>> 8))) & 0xff00ff;
  let g = ((d >>> 8) & 0xff) + ((((colour >>> 8) & 0xff) * w) >>> 8);
  if (g > 255) g = 255;
  pixels[o] = 0xff000000 | rb | (g << 8);
}

/** Adds a dot of light around a point that need not sit on a whole pixel. */
function splat(pixels: Uint32Array, width: number, height: number, x: number, y: number, r: number, colour: number) {
  if (r < 1.1) {
    if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) return;
    const px = x | 0;
    const py = y | 0;
    const fx = ((x - px) * 256) | 0;
    const fy = ((y - py) * 256) | 0;
    const o = py * width + px;
    add(pixels, o, colour, ((256 - fx) * (256 - fy)) >> 8);
    add(pixels, o + 1, colour, (fx * (256 - fy)) >> 8);
    add(pixels, o + width, colour, ((256 - fx) * fy) >> 8);
    add(pixels, o + width + 1, colour, (fx * fy) >> 8);
    return;
  }
  const x0 = Math.max(0, Math.ceil(x - r));
  const x1 = Math.min(width - 1, Math.floor(x + r));
  const y0 = Math.max(0, Math.ceil(y - r));
  const y1 = Math.min(height - 1, Math.floor(y + r));
  const slope = 410 / (r * r);
  for (let py = y0; py <= y1; py++) {
    const left = 410 - (py - y) * (py - y) * slope;
    const line = py * width;
    for (let px = x0; px <= x1; px++) {
      const w = (left - (px - x) * (px - x) * slope) | 0;
      if (w > 0) add(pixels, line + px, colour, w > 256 ? 256 : w);
    }
  }
}

/** Every eighth line of the background per frame moves on to the current colour. */
function paintBack() {
  for (let y = row; y < height; y += 8) {
    let o = y * width;
    for (const end = o + width; o < end; o++) {
      const g = glow[o];
      back[o] = 0xff000000 | ((11.5 + tint[2] * g) << 16) | ((5.5 + tint[1] * g) << 8) | (3.5 + tint[0] * g);
    }
  }
  row = (row + 3) % 8;
}

const middle = () => (tall ? [width * 0.5, height * 0.34] : [width * 0.7, height * 0.5]);

function draw(step: number) {
  if (!context || !width) return;
  const from = clamp(Math.floor(position), -1, COLOURS.length - 1);
  const to = Math.min(COLOURS.length - 1, from + 1);
  const part = clamp(position - from);
  const A = shapes[from + 1];
  const B = shapes[to + 1];
  const coloursA = COLOURS[Math.max(0, from)];
  const coloursB = COLOURS[to];

  const target = part > 0.5 ? coloursB[MAIN] : coloursA[MAIN];
  const follow = calm ? 1 : Math.min(1, step * 5);
  let off = 0;
  for (let k = 0; k < 3; k++) {
    off += Math.abs(target[k] - tint[k]);
    tint[k] += (target[k] - tint[k]) * follow;
  }
  // Eight more frames, so that every line has the last colour
  if (off > 1) stale = 8;
  for (let k = calm ? 8 : 1; k > 0 && stale > 0; k--, stale--) paintBack();
  pixels.set(back);
  turnRings();

  const [cx, cy] = middle();
  const scale = (tall ? Math.min(width * 0.36, height * 0.2) : Math.min(height * 0.34, width * 0.2)) * EYE;
  const grain = Math.sqrt((width * height) / 1.8e6) * (tall ? 1.15 : 1.3);
  const yaw = calm ? -0.4 : Math.sin(time * 0.33) * 0.42 + aim[0] * 0.3;
  const pitch = 0.2 + aim[1] * 0.25;
  const [yc, ys, pc, ps] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  // A bright line that runs over the shape now and then
  const scan = ((time * 0.35) % 2.2) * 2 - 1.8;
  const reach = Math.min(width, height) * 0.17;
  const damp = Math.exp(-step * 5);
  const pointerX = pointer ? pointer[0] : 0;
  const pointerY = pointer ? pointer[1] : 0;

  // First where every particle is in space
  const now = time;
  const shown = Math.round(count * share);
  for (let i = 0, o = 0; i < shown; i++, o += 6) {
    place(A, i, now);
    const ca = coloursA[A.colour[i]];
    if (!part) {
      body[o] = spot[0];
      body[o + 1] = spot[1];
      body[o + 2] = spot[2];
      body[o + 3] = spot[3] * (Math.abs(spot[1] - scan) < 0.05 ? 1.9 : 0.8);
      body[o + 4] = A.size[i];
      hue[i] = (ca[2] << 16) | (ca[1] << 8) | ca[0];
      continue;
    }
    const ax = spot[0];
    const ay = spot[1];
    const az = spot[2];
    const al = spot[3];
    place(B, i, now);
    const cb = coloursB[B.colour[i]];
    const e = smooth(clamp(part * 1.45 - late[i] * 0.45));
    // On the way every particle swings around the middle and out, some of them past the camera
    const out = calm ? 0 : Math.sin(e * Math.PI);
    const x = ax + (spot[0] - ax) * e + spread[i * 3] * out;
    const z = az + (spot[2] - az) * e + spread[i * 3 + 2] * out;
    const turn = out * (1.1 + late[i] * 1.5);
    const tc = Math.cos(turn);
    const ts = Math.sin(turn);
    body[o] = x * tc + z * ts;
    body[o + 1] = ay + (spot[1] - ay) * e + spread[i * 3 + 1] * out;
    body[o + 2] = z * tc - x * ts;
    body[o + 3] = (al + (spot[3] - al) * e) * (0.8 + out * 0.5);
    body[o + 4] = A.size[i] + (B.size[i] - A.size[i]) * e;
    hue[i] = ((ca[2] + (cb[2] - ca[2]) * e) << 16) | ((ca[1] + (cb[1] - ca[1]) * e) << 8) | (ca[0] + (cb[0] - ca[0]) * e);
  }
  // The waves on the ground
  const ga = coloursA[ACCENT];
  const gb = coloursB[ACCENT];
  const groundHue = ((ga[2] + (gb[2] - ga[2]) * part) << 16) | ((ga[1] + (gb[1] - ga[1]) * part) << 8) | (ga[0] + (gb[0] - ga[0]) * part);
  const shownGround = Math.round(ground * share);
  for (let i = count, o = count * 6; i < count + shownGround; i++, o += 6) {
    const x = spread[i * 3];
    const z = spread[i * 3 + 2];
    const far = Math.sqrt(x * x + z * z);
    body[o] = x;
    body[o + 1] = FLOOR + Math.sin(far * 3.2 - now * 1.8) * 0.05 + Math.sin(x * 1.7 + now * 0.7) * 0.04;
    body[o + 2] = z;
    body[o + 3] = 1.7 * Math.max(0, 1 - far / 5);
    body[o + 4] = 0.8;
    hue[i] = groundHue;
  }

  // Then what the camera sees of it
  const [w, h, px] = [width, height, pixels];
  const crowd = waves.length;
  for (let i = 0; i < count + shownGround; i++) {
    if (i === shown) i = count;
    const p = i * 6;
    const x = body[p];
    const y = body[p + 1];
    const z = body[p + 2];
    const z1 = z * yc - x * ys;
    const depth = EYE - (z1 * pc + y * ps);
    if (depth < 0.35) continue;
    const k = scale / depth;
    let sx = cx + (x * yc + z * ys) * k;
    let sy = cy - (y * pc - z1 * ps) * k;
    let light = body[p + 3];
    if (!calm) {
      const o = i * 4;
      let moved = push[o] !== 0 || push[o + 1] !== 0;
      if (pointer) {
        const dx = sx + push[o] - pointerX;
        const dy = sy + push[o + 1] - pointerY;
        const square = dx * dx + dy * dy;
        if (square < reach * reach) {
          const far = Math.sqrt(square);
          const near = 1 - far / reach;
          const force = (near * near * reach * 32 * step) / (far + 1);
          push[o + 2] += dx * force;
          push[o + 3] += dy * force;
          moved = true;
        }
      }
      for (let n = 0; n < crowd; n++) {
        const wave = waves[n];
        const dx = sx - wave.x;
        const dy = sy - wave.y;
        const far = Math.sqrt(dx * dx + dy * dy) + 1;
        const age = now - wave.born;
        const off = Math.abs(far - age * h * 1.3) / (h * 0.12);
        if (off < 1) {
          const force = ((1 - off) * (1 - age / 1.6) * h * 26 * step) / far;
          push[o + 2] += dx * force;
          push[o + 3] += dy * force;
          moved = true;
        }
      }
      if (moved) {
        push[o + 2] = (push[o + 2] - push[o] * step * 26) * damp;
        push[o + 3] = (push[o + 3] - push[o + 1] * step * 26) * damp;
        push[o] += push[o + 2] * step;
        push[o + 1] += push[o + 3] * step;
        // Back in place: nothing more to work out for this one
        if (Math.abs(push[o]) + Math.abs(push[o + 1]) + Math.abs(push[o + 2]) + Math.abs(push[o + 3]) < 0.2) push.fill(0, o, o + 4);
        sx += push[o];
        sy += push[o + 1];
        // What is pushed lights up
        light *= 1 + Math.min(1, (Math.abs(push[o]) + Math.abs(push[o + 1])) / reach);
      }
    }
    const near = EYE / depth;
    const radius = body[p + 4] * grain * near;
    if (sx < -radius || sy < -radius || sx > w + radius || sy > h + radius) continue;
    // Near ones are large but dim, like sparks out of focus
    const strength = light * Math.min(1.3, near * near * 1.28) * (radius > 3 ? 3 / radius : 1);
    const c = hue[i];
    const blue = Math.min(255, (c >>> 16) * strength);
    const green = Math.min(255, ((c >>> 8) & 255) * strength);
    const red = Math.min(255, (c & 255) * strength);
    splat(px, w, h, sx, sy, radius, (blue << 16) | (green << 8) | red);
  }
  context.putImageData(image, 0, 0);
}

const nextFrame = (f: (now: number) => void) => (self.requestAnimationFrame ? self.requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));

function tick(now: number) {
  if (!visible || calm) {
    running = false;
    return;
  }
  const step = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += step;
  position += (wanted - position) * Math.min(1, step * 9);
  if (Math.abs(wanted - position) < 0.0005) position = wanted;
  const goal = pointer ? [(pointer[0] / width) * 2 - 1, (pointer[1] / height) * 2 - 1] : [0, 0];
  aim = [aim[0] + (goal[0] - aim[0]) * step * 3, aim[1] + (goal[1] - aim[1]) * step * 3];
  while (waves.length && time - waves[0].born > 1.6) waves.shift();
  const start = performance.now();
  draw(step);
  cost += (performance.now() - start - cost) * 0.05;
  // Fewer particles before fewer frames
  if (cost > 11 && share > 0.32) share -= 0.01;
  else if (cost < 8 && share < 1) share += 0.004;
  nextFrame(tick);
}

function wake() {
  if (calm) {
    position = Math.max(0, wanted);
    time = 2;
    draw(0);
  } else if (visible && !running && context) {
    running = true;
    last = performance.now();
    nextFrame(tick);
  }
}

function resize(w: number, h: number) {
  if (!context || !w || !h) return;
  [width, height] = [w, h];
  context.canvas.width = w;
  context.canvas.height = h;
  image = context.createImageData(w, h);
  pixels = new Uint32Array(image.data.buffer);
  back = new Uint32Array(w * h);
  glow = new Float32Array(w * h);
  const [cx, cy] = middle();
  const r = Math.max(w * 0.5, h * 0.75);
  for (let y = 0, o = 0; y < h; y++) {
    for (let x = 0; x < w; x++, o++) {
      const d = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r);
      // A little noise keeps the soft glow free of steps
      glow[o] = d * d * 0.36 + (Math.random() - 0.5) * 0.008;
    }
  }
  for (let k = 0; k < 8; k++) paintBack();
}

addEventListener('message', ({ data }: MessageEvent<SwarmMessage>) => {
  if ('canvas' in data) {
    ({ tall, calm } = data);
    context = data.canvas.getContext('2d', { alpha: false });
    count = tall ? 11000 : 24000;
    ground = tall ? 2600 : 6000;
    shapes = [cloud, atom, database, rocket, devices].map((make) => build(count, make));
    late = Float32Array.from({ length: count }, () => random());
    body = new Float32Array((count + ground) * 6);
    hue = new Uint32Array(count + ground);
    push = new Float32Array((count + ground) * 4);
    spread = new Float32Array((count + ground) * 3);
    for (let i = 0; i < count + ground; i++) {
      const way = i < count ? onSphere(random(0.2, 1.5)) : [random(-5, 5), 0, random(-5, 3)];
      if (i < count) way[2] = way[2] * 0.8 + random(0, 1.5);
      spread.set(way, i * 3);
    }
    tint.splice(0, 3, ...COLOURS[0][MAIN]);
  } else if ('width' in data) {
    resize(data.width, data.height);
    if (width) draw(0);
    postMessage('ready');
  } else if ('position' in data) wanted = data.position;
  else if ('pointer' in data) pointer = data.pointer;
  else if ('burst' in data) waves.push({ x: data.burst[0], y: data.burst[1], born: time });
  else visible = data.visible;
  wake();
});
