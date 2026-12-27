/**
 * The drive through the years, drawn away from the page's own thread and without a graphics card: a road of flat
 * pieces that bends and climbs, from a bright morning to a city at night. It draws only when the page scrolls.
 */
import { clamp, ease, lerp, seg } from '@/lib/motion/math';
import { GAP, HORIZON, LENS, YEARS, heading, pull, readAt, roadAt, viewOf, yearAt } from './road';

export type RoadMessage =
  | { canvas: OffscreenCanvas; tall: boolean; font: string }
  | { width: number; height: number }
  /** 0 is the empty road, then one for every sign. */
  | { position: number };

type Colour = [number, number, number];
/** Sky above, sky at the horizon, ground, hills far and near. One row for every stop. */
const DAY: Colour[][] = [
  [[92, 184, 247], [238, 248, 255], [58, 146, 210], [168, 214, 245], [104, 178, 228]],
  [[70, 172, 246], [226, 243, 255], [44, 134, 204], [150, 204, 242], [86, 166, 222]],
  [[2, 139, 239], [172, 220, 255], [20, 108, 182], [104, 178, 234], [46, 136, 206]],
  [[8, 42, 104], [92, 178, 246], [12, 62, 124], [38, 104, 182], [18, 74, 142]],
  [[1, 4, 14], [10, 48, 104], [4, 18, 42], [8, 34, 76], [5, 22, 52]],
  [[0, 2, 8], [12, 66, 140], [3, 13, 32], [8, 36, 82], [4, 20, 48]],
];
const FAR = 120;
const STEP = 2;
/** Fewer pixels before fewer frames. */
const PIXELS = 1.35e6;

let g: OffscreenCanvasRenderingContext2D | null = null;
let tall = false;
let font = 'sans-serif';
let width = 0;
let height = 0;
let position = 0;
let waiting = false;
let city: OffscreenCanvas | null = null;
let sharp = 1;
let slow = 0;
let full = [0, 0];

const css = ([r, g, b]: Colour) => `rgb(${r | 0},${g | 0},${b | 0})`;
const mix = (a: Colour, b: Colour, t: number): Colour => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** The same number for the same place, every time. */
const chance = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Houses with lit windows, drawn once. */
function buildCity() {
  city = new OffscreenCanvas(1800, 300);
  const c = city.getContext('2d')!;
  for (const [layer, tone] of [[0, '#0c2f63'], [1, '#061a3a']] as const) {
    for (let x = 0, i = 0; x < 1800; i++) {
      const w = 34 + chance(i + layer * 50) * 62;
      const middle = 1 - Math.abs(x / 900 - 1);
      const h = (60 + chance(i * 3 + layer) * 90 + middle * 120) * (layer ? 0.72 : 1);
      c.fillStyle = tone;
      c.fillRect(x, 300 - h, w - 3, h);
      if (chance(i * 7) > 0.7) c.fillRect(x + w / 2 - 2, 300 - h - 26, 3, 26);
      for (let y = 300 - h + 9; y < 290; y += 13)
        for (let a = x + 7; a < x + w - 12; a += 12)
          if (chance(a * 1.7 + y * 3.1) > 0.56) {
            c.fillStyle = chance(a + y) > 0.72 ? '#ffffff' : '#3fb0ff';
            c.fillRect(a, y, 5, 6);
          }
      x += w;
    }
  }
}

function hills(tone: Colour, base: number, size: number, shift: number, wave: number) {
  if (!g) return;
  g.fillStyle = css(tone);
  g.beginPath();
  g.moveTo(0, height);
  for (let i = 0; i <= 48; i++) {
    const x = (i / 48) * width;
    const u = (x / height + shift) * wave;
    g.lineTo(x, base - size * (0.5 + 0.3 * Math.sin(u * 2.1) + 0.2 * Math.sin(u * 5.3 + 1)));
  }
  g.lineTo(width, height);
  g.fill();
}

const quad = (tone: string, x1: number, y1: number, w1: number, x2: number, y2: number, w2: number) => {
  g!.fillStyle = tone;
  g!.beginPath();
  g!.moveTo(x1 - w1, y1);
  g!.lineTo(x1 + w1, y1);
  g!.lineTo(x2 + w2, y2);
  g!.lineTo(x2 - w2, y2);
  g!.fill();
};

/** The robot's car from behind. `w` is its width. */
function car(x: number, y: number, w: number, lean: number, night: number) {
  if (!g) return;
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(0,8,24,.42)';
  g.beginPath();
  g.ellipse(0, 0, w * 0.56, w * 0.075, 0, 0, 7);
  g.fill();
  g.rotate(lean * 0.035);
  const box = (tone: string, bx: number, by: number, bw: number, bh: number, r: number | number[]) => {
    g!.fillStyle = tone;
    g!.beginPath();
    g!.roundRect(bx * w, by * w, bw * w, bh * w, Array.isArray(r) ? r.map((v) => v * w) : r * w);
    g!.fill();
  };
  box('#05080f', -0.44, -0.2, 0.17, 0.21, 0.04);
  box('#05080f', 0.27, -0.2, 0.17, 0.21, 0.04);
  // The robot looks ahead: the back of his head, over the seat
  g.save();
  g.translate(lean * w * 0.02, 0);
  box('#0a5fa8', -0.012, -0.86, 0.024, 0.1, 0.01);
  g.fillStyle = '#4fc3ff';
  g.beginPath();
  g.arc(0, -0.87 * w, 0.028 * w, 0, 7);
  g.fill();
  box('#0277cc', -0.235, -0.66, 0.08, 0.15, 0.035);
  box('#0277cc', 0.155, -0.66, 0.08, 0.15, 0.035);
  box('#dfe9f5', -0.19, -0.77, 0.38, 0.36, 0.16);
  box('#ffffff', -0.15, -0.76, 0.24, 0.17, 0.085);
  box('#0b1626', -0.21, -0.47, 0.42, 0.14, 0.05);
  g.restore();
  box('#0166b3', -0.4, -0.4, 0.8, 0.14, [0.1, 0.1, 0, 0]);
  box('#028bef', -0.48, -0.335, 0.96, 0.24, 0.08);
  box('#46b1ff', -0.42, -0.325, 0.84, 0.035, 0.018);
  box('#013f73', -0.45, -0.14, 0.9, 0.07, 0.03);
  if (night > 0) {
    g.globalAlpha = night * 0.4;
    box('#ff4a4a', -0.5, -0.31, 0.27, 0.13, 0.065);
    box('#ff4a4a', 0.23, -0.31, 0.27, 0.13, 0.065);
    g.globalAlpha = 1;
  }
  box('#ff3b3b', -0.44, -0.275, 0.16, 0.06, 0.03);
  box('#ff3b3b', 0.28, -0.275, 0.16, 0.06, 0.03);
  box('#ffffff', -0.15, -0.265, 0.3, 0.115, 0.02);
  g.fillStyle = '#05080f';
  g.font = `800 ${w * 0.1}px ${font}`;
  g.textAlign = 'center';
  g.fillText(String(Math.floor(yearAt(position) + 0.001)), 0, -0.172 * w);
  g.restore();
}

function draw() {
  waiting = false;
  if (!g || !width) return;
  const start = performance.now();
  const { eye, half } = viewOf(tall);
  const at = clamp(position, 0, DAY.length - 1.0001);
  const k = Math.floor(at);
  const [top, low, ground, far, near] = DAY[k].map((tone, i) => mix(tone, DAY[k + 1][i], ease.soft(at - k)));
  const night = seg(position, 2.9, 3.9);
  const cam = position * GAP;
  const middle = width / 2;
  const horizon = height * HORIZON;
  const lens = height * LENS;
  const aim = heading(cam);

  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, css(top));
  sky.addColorStop(1, css(low));
  g.fillStyle = sky;
  g.fillRect(0, 0, width, horizon + height * 0.12);

  if (night > 0) {
    g.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = night * (0.25 + chance(i * 3.3) * 0.75);
      const size = (chance(i) > 0.85 ? 0.0036 : 0.002) * height;
      g.fillRect((((chance(i * 1.9) - aim * 0.12) % 1) + 1) % 1 * width, chance(i * 5.7) * horizon * 0.9, size, size);
    }
    g.globalAlpha = 1;
  }
  // The sun climbs, and goes down behind the hills after the third stop. Then the moon comes
  const sun = (x: number, y: number, r: number, tone: string, light: number) => {
    g!.fillStyle = tone;
    for (const [size, alpha] of [[2.6, 0.1], [1.75, 0.16], [1, 1]]) {
      g!.globalAlpha = alpha * light;
      g!.beginPath();
      g!.arc(x, y, r * size, 0, 7);
      g!.fill();
    }
    g!.globalAlpha = 1;
  };
  const drift = middle - aim * height * 0.5;
  if (position < 3.7) sun(drift + width * lerp(-0.3, 0.3, position / 3.4), horizon - height * (0.36 * Math.sin(clamp(position / 3.3, 0, 1.15) * Math.PI) + 0.05), height * 0.055, '#fff', 1);
  if (night > 0) sun(drift - width * 0.3, horizon - height * (0.1 + 0.24 * night), height * 0.04, '#e8f4ff', night);

  hills(far, horizon + height * 0.02, height * 0.13, aim * 0.6, 2.2);
  const rise = seg(position, 3.1, 4.1, ease.out);
  if (city && rise > 0) {
    const w = Math.max(width * 1.35, height * 2.1);
    const h = (w / 1800) * 300;
    const up = horizon + height * 0.03 - h * rise;
    g.drawImage(city, middle - w / 2 - aim * height * 0.45, up, w, h);
  }
  hills(near, horizon + height * 0.035, height * 0.075 * (1 - rise * 0.6), aim * 1.1 + 3, 3.1);

  // The ground and the road, from far to near
  const first = Math.floor(cam / STEP);
  const count = Math.ceil(FAR / STEP);
  const place = (z: number) => {
    const depth = Math.max(0.35, z - cam);
    const [x, y] = roadAt(z, cam);
    const scale = lens / depth;
    // Whole pixels, or the edges of the pieces show as lines
    return { x: middle + x * scale, y: Math.round(horizon + (eye - y) * scale), scale };
  };
  const light = mix([255, 255, 255], low, 0.12);
  const tar = mix([54, 74, 100], [10, 18, 34], night);
  const rail = 2 * half;
  let back = place((first + count) * STEP);
  g.fillStyle = css(mix(ground, low, 0.8));
  g.fillRect(0, back.y, width, height - back.y);
  for (let i = count - 1; i >= 0; i--) {
    const z = (first + i) * STEP;
    const front = place(z);
    const fog = clamp((z - cam) / FAR) ** 1.6 * 0.85;
    const odd = (first + i) % 4 < 2;
    const stripe = (first + i) % 4 === 0;
    const { y } = back;
    if (front.y > y) {
      g.fillStyle = css(mix(odd ? ground : mix(ground, [255, 255, 255], night ? 0.035 : 0.09), low, fog));
      g.fillRect(0, y, width, front.y - y);
      quad(css(mix(odd ? light : [2, 139, 239], low, fog)), back.x, y, half * 1.09 * back.scale, front.x, front.y, half * 1.09 * front.scale);
      quad(css(mix(tar, low, fog)), back.x, y, half * back.scale, front.x, front.y, half * front.scale);
      if (stripe) quad(css(mix(light, low, fog)), back.x, y, half * 0.025 * back.scale, front.x, front.y, half * 0.025 * front.scale);
    }
    // What stands beside the road
    const n = first + i;
    if (z - cam > 1.2) {
      const seen = 1 - fog;
      if (n % 7 === 0)
        for (const side of [-1, 1]) {
          const x = front.x + side * half * 1.35 * front.scale;
          const h = 3.4 * front.scale;
          const t = Math.max(1, 0.07 * front.scale);
          g.globalAlpha = seen;
          g.fillStyle = css(mix([210, 228, 244], [40, 74, 118], night));
          g.fillRect(x - t / 2, front.y - h, t, h);
          g.fillRect(Math.min(x, x - side * h * 0.2), front.y - h, h * 0.2, t);
          if (night > 0) {
            g.fillStyle = '#7fd0ff';
            for (const [size, alpha] of [[0.3, 0.16], [0.16, 0.3], [0.06, 1]]) {
              g.globalAlpha = seen * night * alpha;
              g.beginPath();
              g.arc(x - side * h * 0.2, front.y - h + t, size * h, 0, 7);
              g.fill();
            }
          }
          g.globalAlpha = 1;
        }
      else if (chance(n * 1.3) > 0.45) {
        // Trees, in the shape of the logo's triangle
        const side = chance(n * 2.7) > 0.5 ? 1 : -1;
        const x = front.x + side * (rail + chance(n * 4.1) * 9) * front.scale;
        const h = (1.8 + chance(n * 5.9) * 2.2) * front.scale;
        if (x > -h && x < width + h) {
          const tone = mix(mix(near, [2, 60, 118], 0.55), low, fog);
          for (const [up, size] of [[0.15, 1], [0.48, 0.72]]) {
            g.fillStyle = css(mix(tone, [255, 255, 255], up * 0.22));
            g.beginPath();
            g.moveTo(x, front.y - h * (up + size * 0.62));
            g.lineTo(x + h * 0.34 * size, front.y - h * up);
            g.lineTo(x - h * 0.34 * size, front.y - h * up);
            g.fill();
          }
          g.fillStyle = css(mix([12, 44, 84], low, fog));
          g.fillRect(x - h * 0.03, front.y - h * 0.15, h * 0.06, h * 0.16);
        }
      }
    }
    // A post for every year
    for (const post of posts) {
      if (post.z < z || post.z >= z + STEP || post.z - cam < 1.4) continue;
      const here = place(post.z);
      const u = here.scale;
      const x = here.x - half * 1.55 * u;
      g.fillStyle = css(mix([255, 255, 255], low, fog));
      g.fillRect(x - 0.05 * u, here.y - 1.3 * u, 0.1 * u, 1.3 * u);
      g.beginPath();
      g.roundRect(x - 0.85 * u, here.y - 2.1 * u, 1.7 * u, 0.85 * u, 0.12 * u);
      g.fill();
      if (u > height * 0.02) {
        g.fillStyle = '#024e88';
        g.font = `800 ${0.6 * u}px ${font}`;
        g.textAlign = 'center';
        g.fillText(String(post.year), x, here.y - 1.46 * u);
      }
    }
    back = front;
  }

  const size = tall ? width * 0.33 : height * 0.29;
  const swing = clamp(pull(cam), -1, 1);
  const carX = tall ? width * 0.66 : middle + half * 0.42 * height * 0.33;
  const carY = height * (tall ? 0.955 : 0.965) + Math.sin(cam * 1.7) * height * 0.0022;
  if (night > 0) {
    // Headlights on the road
    g.globalAlpha = night * 0.17;
    quad('#cfeaff', carX - swing * size * 0.1, carY - size * 0.95, size * 0.28, carX, carY - size * 0.1, size * 0.52);
    g.globalAlpha = 1;
  }
  car(carX + swing * size * 0.08, carY, size, swing, night);

  // A slow computer gets fewer pixels
  slow += (performance.now() - start - slow) * 0.08;
  if (slow > 15 && sharp > 0.65) {
    sharp *= 0.86;
    slow = 9;
    resize();
  }
}

let posts: { year: number; z: number }[] = [];

function resize() {
  if (!g) return;
  [width, height] = full.map((v) => Math.round(v * sharp));
  g.canvas.width = width;
  g.canvas.height = height;
  later();
}

function later() {
  if (waiting) return;
  waiting = true;
  if (self.requestAnimationFrame) self.requestAnimationFrame(draw);
  else setTimeout(draw, 16);
}

addEventListener('message', ({ data }: MessageEvent<RoadMessage>) => {
  if ('canvas' in data) {
    ({ tall, font } = data);
    g = data.canvas.getContext('2d', { alpha: false });
    buildCity();
    posts = YEARS.slice(1, -1).flatMap((from, i) => {
      const to = YEARS[i + 2];
      return Array.from({ length: Math.max(0, to - from - 1) }, (_, n) => ({ year: from + n + 1, z: (i + 1 + (n + 1) / (to - from)) * GAP + readAt(tall) }));
    });
  } else if ('width' in data) {
    full = [data.width, data.height].map((v) => v * Math.min(1, Math.sqrt(PIXELS / (data.width * data.height))));
    resize();
    postMessage('ready');
  } else {
    ({ position } = data);
    later();
  }
});
