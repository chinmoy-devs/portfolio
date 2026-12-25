/** What the film shows, in pixels of its frames. tools/film makes them 1984/1920 larger, for the edge. */
export const FILM = { wide: [1920, 1080], tall: [852, 1513] } as const;

/** The large still pictures have this many pixels for one of the film. */
const FINEST = 1.5;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * How the film covers a box of the page. `unit` is the size of one film pixel in CSS pixels, `size` that of
 * the canvas. A box that is almost as large as the film gets its pixels one to one: scaling them by
 * a hundredth, as a scroll bar would do, makes the whole picture soft. On a finer screen, such as a phone's,
 * a film pixel gets `zoom` canvas pixels, so that what is drawn larger or on top stays sharp.
 */
export function filmView(width: number, height: number, shape: keyof typeof FILM) {
  const ratio = window.devicePixelRatio;
  const [w, h] = [width * ratio, height * ratio];
  const cover = Math.max(w / FILM[shape][0], h / FILM[shape][1]);
  const scale = cover > 0.9 && cover < 1.02 ? 1 : cover;
  const zoom = clamp(scale, 1, FINEST);
  const canvas = zoom / scale;
  return { unit: scale / ratio, zoom, size: [Math.round(w * canvas), Math.round(h * canvas)] as const };
}
