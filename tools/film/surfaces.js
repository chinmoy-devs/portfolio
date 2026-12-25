// What things are made of: wood, cloth, plaster... Every kind is one small picture that repeats,
// with the slope of the surface in red and green, how light it is in blue and how rough in alpha.
// It is laid on from three sides (see `mat` in studio.js), so nothing needs texture coordinates.
import * as THREE from 'three';

const N = 1024;
const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise that repeats after 1, with fx by fy cells. */
const noise = (u, v, fx, fy, s) => {
  const [x, y] = [u * fx, v * fy];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const [p, q] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)];
  const [i0, i1, j0, j1] = [((i % fx) + fx) % fx, (((i + 1) % fx) + fx) % fx, ((j % fy) + fy) % fy, (((j + 1) % fy) + fy) % fy];
  const top = hash(i0, j0, s) * (1 - p) + hash(i1, j0, s) * p;
  const low = hash(i0, j1, s) * (1 - p) + hash(i1, j1, s) * p;
  return top * (1 - q) + low * q;
};
const cloudy = (u, v, fx, fy, s, n = 4) => {
  let [sum, size, all] = [0, 1, 0];
  for (let i = 0; i < n; i++) {
    sum += noise(u, v, fx << i, fy << i, s + i) * size;
    all += size;
    size *= 0.5;
  }
  return sum / all;
};
/** Distance to the closest and the second closest point of a scattered grid. */
const cells = (u, v, f, s) => {
  const [x, y] = [u * f, v * f];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  let [a, b] = [9, 9];
  for (let k = -1; k < 2; k++)
    for (let l = -1; l < 2; l++) {
      const [p, q] = [(i + k + f) % f, (j + l + f) % f];
      const d = Math.hypot(i + k + hash(p, q, s) - x, j + l + hash(p, q, s + 1) - y);
      if (d < a) [a, b] = [d, a];
      else if (d < b) b = d;
    }
  return [a, b];
};

/** (u, v) -> [height, lightness, roughness]. `deep` turns the height into slopes. */
const KINDS = {
  // The grain runs along u
  wood: { deep: 5, at: (u, v) => {
    const bend = cloudy(u, v, 2, 4, 3, 3);
    const ring = 0.5 + 0.5 * Math.sin((v * 9 + bend * 3.4) * Math.PI * 2);
    const fibre = cloudy(u, v, 6, 150, 9, 2);
    const pore = noise(u, v, 26, 330, 21) > 0.8 ? 1 : 0;
    return [fibre * 0.5 - pore * 0.5 + ring * 0.12, 0.42 + ring ** 1.6 * 0.24 + fibre * 0.3 - pore * 0.16 + (bend - 0.5) * 0.3, 0.55 + fibre * 0.3 - ring * 0.1];
  } },
  cloth: { deep: 16, at: (u, v) => {
    const n = 88;
    const [x, y] = [u * n, v * n];
    const over = (Math.floor(x) + Math.floor(y)) % 2;
    const [a, b] = [Math.sin((x % 1) * Math.PI), Math.sin((y % 1) * Math.PI)];
    const thread = over ? noise(u, v, n, 12, 4) : noise(u, v, 12, n, 5);
    const h = over ? a ** 0.6 * (0.55 + 0.45 * b) : b ** 0.6 * (0.55 + 0.45 * a);
    return [h * 0.8 + noise(u, v, 420, 420, 8) * 0.25, 0.5 + h * 0.26 + (thread - 0.5) * 0.32 + (cloudy(u, v, 4, 4, 6) - 0.5) * 0.16, 0.9];
  } },
  plaster: { deep: 7, at: (u, v) => {
    const h = cloudy(u, v, 48, 48, 2, 4);
    return [h, 0.72 + (cloudy(u, v, 3, 3, 12, 4) - 0.5) * 0.14 + (h - 0.5) * 0.08, 0.8 + h * 0.2];
  } },
  rug: { deep: 34, at: (u, v) => {
    const [a] = cells(u, v, 72, 7);
    const h = Math.max(0, 1 - a) + noise(u, v, 340, 340, 3) * 0.5;
    return [h, 0.3 + h * 0.36 + (cloudy(u, v, 5, 5, 6) - 0.5) * 0.3, 1];
  } },
  leather: { deep: 9, at: (u, v) => {
    const [a, b] = cells(u + cloudy(u, v, 8, 8, 5, 2) * 0.012, v, 60, 3);
    const h = Math.min(1, (b - a) * 3.4);
    return [h * 0.7 + cloudy(u, v, 6, 6, 9, 3) * 0.6, 0.66 + h * 0.1 + (cloudy(u, v, 4, 4, 2) - 0.5) * 0.16, 0.6 + (1 - h) * 0.3];
  } },
  // Hairlines along u
  metal: { deep: 2.5, at: (u, v) => {
    const h = cloudy(u, v, 4, 380, 2, 2);
    return [h, 0.68 + (h - 0.5) * 0.14, 0.6 + h * 0.4];
  } },
  // The edges of a stack of sheets, along u
  paper: { deep: 6, at: (u, v) => {
    const h = noise(u, v, 3, 190, 4);
    return [h, 0.6 + h * 0.2, 0.95];
  } },
  // Smooth, but handled: small dents and smudges
  smooth: { deep: 1.2, at: (u, v) => {
    const h = cloudy(u, v, 20, 20, 3, 5);
    return [h, 0.7 + (h - 0.5) * 0.04, 0.6 + (cloudy(u, v, 5, 5, 8, 4) - 0.3) * 0.55];
  } },
  // Fine veins off a middle line
  leaf: { deep: 6, at: (u, v) => {
    const h = cloudy(u, v, 10, 60, 5, 3);
    return [h, 0.5 + h * 0.34, 0.6 + h * 0.3];
  } },
};

const made = {};
export const surface = (kind) =>
  (made[kind] ??= (() => {
    const { deep, at } = KINDS[kind];
    const [high, light, rough] = [0, 0, 0].map(() => new Float32Array(N * N));
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        [high[i], light[i], rough[i]] = at((x + 0.5) / N, (y + 0.5) / N);
      }
    const data = new Uint8Array(N * N * 4);
    const byte = (v) => Math.min(255, Math.max(0, Math.round(v * 255)));
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        const dx = high[y * N + ((x + 1) % N)] - high[y * N + ((x + N - 1) % N)];
        const dy = high[((y + 1) % N) * N + x] - high[((y + N - 1) % N) * N + x];
        data.set([byte(0.5 + dx * deep * 0.05), byte(0.5 + dy * deep * 0.05), byte(light[i]), byte(rough[i])], i * 4);
      }
    const t = new THREE.DataTexture(data, N, N);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  })());
export { cloudy, noise };
