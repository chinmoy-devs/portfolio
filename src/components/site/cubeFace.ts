/** The portrait as a relief of cubes. Lengths: it is FACE wide, with its middle at 0. */
import { clamp } from '@/lib/motion/math';

export const FACE = 1.9;
/** Floats per cube: place, half its width, colour, and 1 for the loose ones at the lower edge. */
export const SIZE = 8;
/** The photographs that take turns. */
export const FACES = ['/hero-image/chinmoy-hoodie.webp', '/hero-image/chinmoy-arms.webp'];
/** From this share of their height on, only loose cubes are left. */
export const CRUMBLE = 0.965;
/** The strip above that sheds them. */
const SHEDS = 0.12;

/** The same numbers every time, so every visitor sees the same picture. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** `pixels` has one pixel per cube. The cubes come sorted from top to bottom. */
export function makeFace(pixels: Uint8ClampedArray, w: number, h: number) {
  const cell = FACE / w;
  // The further from the outline, the higher
  const deep = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const o = j * w + i;
      // What such a cube has too much at the outline is cut off when it is drawn
      if (pixels[o * 4 + 3] > 24) deep[o] = 1 + Math.min(i ? deep[o - 1] : 0, j ? deep[o - w] : 0);
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      const o = j * w + i;
      // The lower edge is a cut and no outline
      if (deep[o]) deep[o] = Math.min(deep[o], 1 + (i < w - 1 ? deep[o + 1] : 0), 1 + (j < h - 1 ? deep[o + w] : 99));
    }
  const level = (o: number) => Math.round(Math.sqrt(1 - (1 - clamp(deep[o] / (w * 0.22))) ** 2) * w * 0.17);
  const roll = dice(5);
  const list: number[] = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const o = j * w + i;
      if (!deep[o]) continue;
      const paint = [0, 1, 2].map((c) => pixels[o * 4 + c] / 255);
      const x = (i - (w - 1) / 2) * cell;
      const y = ((h - 1) / 2 - j) * cell;
      const top = level(o);
      const low = (j / h - CRUMBLE) / SHEDS + 1;
      if (low > 0 && deep[o] && roll() < 0.42) {
        // The further down, the fewer and the smaller
        const fall = roll() ** 1.6;
        list.push(x + (roll() - 0.5) * 0.08, ((h - 1) / 2 - CRUMBLE * h) * cell - fall * 0.13, top * cell - 0.2 + (roll() - 0.5) * 0.2 * fall, (cell / 2) * (1 - 0.5 * fall), ...paint, 1);
      }
      if (j / h > CRUMBLE) continue;
      // Closes the steps to lower neighbours
      let foot = top;
      for (const n of [o - 1, o + 1, o - w]) if (deep[n]) foot = Math.min(foot, level(n) + 1);
      for (let k = Math.max(0, foot); k <= top; k++) list.push(x, y, k * cell - 0.2, cell / 2, ...paint, 0);
    }
  return new Float32Array(list);
}

/** The same cubes and, spread evenly among them, some of them twice, until there are `count`. */
export function stretch(data: Float32Array, count: number) {
  const own = data.length / SIZE;
  const all = new Float32Array(count * SIZE);
  for (let i = 0; i < count; i++) {
    const o = Math.floor((i * own) / count) * SIZE;
    all.set(data.subarray(o, o + SIZE), i * SIZE);
  }
  return all;
}
