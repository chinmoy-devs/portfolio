export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t,
  in3: (t: number) => t * t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  soft: (t: number) => t * t * (3 - 2 * t),
};

/** Progress of `s` through [a, b], clamped and eased. */
export const seg = (s: number, a: number, b: number, e: (t: number) => number = ease.soft) =>
  e(clamp((s - a) / (b - a)));

/** Moves `v` towards `goal`, equally fast at every frame rate. */
export const chase = (v: number, goal: number, speed: number, dt: number) => goal + (v - goal) * Math.exp(-speed * dt);
