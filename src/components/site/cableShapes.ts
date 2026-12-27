/** Everything the cable turns into, each in one stroke that comes in from the left and leaves to the right at height 0. */
type Point = [number, number];

/** His name, x-height 1. */
const NAME: Point[] = [
  [-1.6, 0], [-0.9, 0], [-0.46, 0.04],
  // c
  [-0.1, 0.36], [0.06, 0.8], [0.34, 1.03], [0.6, 0.9], [0.56, 0.76], [0.36, 0.86], [0.12, 0.72], [0.04, 0.36], [0.2, 0.03], [0.56, 0.08],
  // h
  [0.92, 0.66], [1.22, 1.5], [1.2, 2], [1.02, 1.94], [0.96, 1.3], [0.95, 0.5], [0.97, 0.04], [1.06, 0.2], [1.14, 0.66], [1.38, 1], [1.6, 0.82], [1.62, 0.32], [1.76, 0], [2.02, 0.14],
  // i
  [2.26, 0.7], [2.36, 1], [2.44, 0.8], [2.42, 0.32], [2.55, 0], [2.8, 0.14],
  // n
  [3.02, 0.7], [3.12, 1], [3.2, 0.78], [3.19, 0.3], [3.21, 0.04], [3.3, 0.2], [3.4, 0.68], [3.63, 1], [3.86, 0.82], [3.88, 0.34], [4.01, 0], [4.26, 0.14],
  // m
  [4.48, 0.7], [4.58, 1], [4.66, 0.78], [4.65, 0.3], [4.67, 0.04], [4.76, 0.2], [4.86, 0.68], [5.08, 1], [5.28, 0.8], [5.29, 0.3], [5.31, 0.04], [5.4, 0.2], [5.5, 0.68], [5.72, 1], [5.94, 0.82], [5.96, 0.34], [6.09, 0], [6.34, 0.16],
  // o
  [6.6, 0.62], [6.92, 0.98], [6.66, 0.95], [6.47, 0.52], [6.62, 0.06], [6.98, 0.04], [7.22, 0.46], [7.1, 0.92], [6.96, 0.84], [7.24, 0.7], [7.52, 0.86],
  // y
  [7.68, 1], [7.76, 0.72], [7.8, 0.24], [8.02, 0], [8.28, 0.24], [8.42, 0.76], [8.48, 1], [8.52, 0.62], [8.46, -0.3], [8.32, -0.84], [8.04, -0.92], [7.98, -0.6], [8.3, -0.22], [8.8, 0], [9.5, 0.02], [10.2, 0],
];

/** </>: every bracket goes to its tip and back. */
const CODE: Point[] = [
  [-3.6, 0], [-3, 0], [-2.62, 0.2], [-2.3, 0.62], [-1.94, 0.86], [-1.5, 1.2], [-1.08, 1.5], [-0.98, 1.44], [-1.44, 1.06], [-1.86, 0.74], [-1.44, 0.4], [-1.02, 0.06], [-0.76, -0.1], [-0.5, 0.06],
  [-0.24, 0.6], [0.04, 1.1], [0.28, 1.5], [0.62, 1.6], [1.02, 1.42], [1.44, 1.08], [1.86, 0.74], [1.44, 0.4], [1, 0.06], [1.08, -0.02], [1.5, 0.28], [1.94, 0.62], [2.3, 0.6], [2.62, 0.2], [3, 0], [3.6, 0],
];

/** Three disks on top of each other: a database. */
const DATABASE: Point[] = [
  [-3.2, 0], [-2.2, 0], [-1.6, 0], [-1.3, 0.1], [-1.2, 0.5], [-1.17, 1.1], [-1.06, 1.44],
  [-0.62, 1.62], [0, 1.68], [0.62, 1.62], [1, 1.44], [0.62, 1.27], [0, 1.2], [-0.62, 1.27], [-1, 1.42], [-1.03, 1.2], [-1, 1], [-0.62, 0.85], [0, 0.78], [0.62, 0.85], [1, 0.98], [1.03, 0.8], [1, 0.58],
  [0.62, 0.42], [0, 0.35], [-0.62, 0.42], [-1, 0.56], [-1.03, 0.36], [-1, 0.14], [-0.62, 0], [0, -0.08], [0.62, 0], [1, 0.16], [1.05, 0.5], [1.05, 1.1], [1.12, 1.32], [1.2, 1.1], [1.22, 0.5], [1.32, 0.1], [1.6, 0], [2.2, 0], [3.2, 0],
];

const ROCKET: Point[] = [
  [-3, 0], [-2, 0], [-1.4, 0], [-1.06, 0.06], [-0.98, 0.3], [-0.84, 0.62], [-0.52, 0.84], [-0.5, 1.1], [-0.36, 1.48], [0, 1.86], [0.36, 1.48], [0.5, 1.1], [0.52, 0.84], [0.84, 0.62], [0.98, 0.3], [0.98, 0.1],
  [0.52, 0.34], [0, 0.36], [-0.44, 0.35], [-0.42, 0.24], [-0.26, 0.04], [0, -0.3], [0.26, 0.02], [0.5, 0.12], [0.8, 0.02], [1.4, 0], [2, 0], [3, 0],
];

/** A laptop and a phone. */
const DEVICES: Point[] = [
  [-3.2, 0], [-2.4, 0], [-1.86, 0.02], [-1.6, 0.24], [-1.58, 0.8], [-1.56, 1.4], [-1.42, 1.54], [-0.5, 1.54], [0.4, 1.54], [0.56, 1.4], [0.56, 0.8], [0.56, 0.36], [0.42, 0.24], [-0.5, 0.24], [-1.3, 0.24], [-1.78, 0.18], [-1.74, 0.02], [-1.2, 0], [0, 0], [1, 0],
  [1.7, 0.01], [1.88, 0.14], [1.9, 0.6], [1.9, 1.08], [1.76, 1.2], [1.3, 1.2], [1.14, 1.08], [1.13, 0.6], [1.14, 0.28], [1.3, 0.18], [1.64, 0.18], [2.04, 0.1], [2.4, 0], [3.2, 0],
];

export interface Stroke {
  /** Steps along the stroke, all equally long: x and y of every one. */
  steps: Float32Array;
  /** Without the straight ends. */
  width: number;
  /** Above the line. */
  height: number;
  /** Thickness of the cable, as part of the stroke's own unit. */
  thick: number;
}

/** Points along the stroke at equal distances, with every corner rounded as a cable would. */
function trace(points: Point[], thick: number, inner: [number, number], soft = 26, count = 460): Stroke {
  const fine: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    // Centripetal: no kinks where points are close
    const gap = (p: Point, q: Point) => Math.max(1e-4, Math.hypot(p[0] - q[0], p[1] - q[1]) ** 0.5);
    const t1 = gap(a, b);
    const t2 = t1 + gap(b, c);
    const t3 = t2 + gap(c, d);
    const parts = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.012));
    for (let k = 0; k < parts; k++) {
      const t = t1 + ((t2 - t1) * k) / parts;
      const mix = (p: number, q: number, u: number, v: number) => ((v - t) * p + (t - u) * q) / (v - u);
      fine.push([0, 1].map((j) => {
        const p1 = mix(a[j], b[j], 0, t1);
        const p2 = mix(b[j], c[j], t1, t2);
        const p3 = mix(c[j], d[j], t2, t3);
        return mix(mix(p1, p2, 0, t2), mix(p2, p3, t1, t3), t1, t2);
      }) as Point);
    }
  }
  for (let round = 0; round < soft; round++) {
    let before = fine[0];
    for (let i = 1; i < fine.length - 1; i++) {
      const here = fine[i];
      const next = fine[i + 1];
      fine[i] = [here[0] * 0.5 + (before[0] + next[0]) * 0.25, here[1] * 0.5 + (before[1] + next[1]) * 0.25];
      before = here;
    }
  }
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const steps = new Float32Array(count * 2);
  let i = 0;
  let last = fine[0];
  for (let k = 0; k < count; k++) {
    const goal = (far[far.length - 1] * (k + 1)) / count;
    while (i < far.length - 2 && far[i + 1] < goal) i++;
    const f = Math.min(1, (goal - far[i]) / (far[i + 1] - far[i] || 1));
    const here: Point = [fine[i][0] + (fine[i + 1][0] - fine[i][0]) * f, fine[i][1] + (fine[i + 1][1] - fine[i][1]) * f];
    steps.set([here[0] - last[0], here[1] - last[1]], k * 2);
    last = here;
  }
  return { steps, width: inner[0], height: inner[1], thick };
}

/** In the order of the story. */
export const makeStrokes = () => [
  trace(NAME, 0.076, [9.4, 2], 60, 1300),
  trace(CODE, 0.062, [5, 1.66]),
  trace(DATABASE, 0.052, [4.4, 1.72]),
  trace(ROCKET, 0.056, [4.2, 1.9]),
  trace(DEVICES, 0.052, [4.6, 1.6]),
];
/** Where the dot of the i belongs, from the start of the name. */
export const DOT: Point = [2.36 + 1.6, 1.52];
/** The window of the rocket, from the start of its stroke. */
export const WINDOW: Point = [3, 1.04];
