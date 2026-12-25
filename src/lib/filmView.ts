/** What the film shows, in pixels of its frames. tools/film makes them 1984/1920 larger, for the edge. */
export const FILM = { wide: [1920, 1080], tall: [852, 1513] } as const;

/**
 * How the film covers a box of the page. `unit` is the size of one film pixel in CSS pixels, `size` that of
 * the canvas. A box that is almost as large as the film gets its pixels one to one: scaling them by
 * a hundredth, as a scroll bar would do, makes the whole picture soft.
 */
export function filmView(width: number, height: number, shape: keyof typeof FILM) {
  const ratio = window.devicePixelRatio;
  const [w, h] = [width * ratio, height * ratio];
  const cover = Math.max(w / FILM[shape][0], h / FILM[shape][1]);
  const scale = cover > 0.9 && cover < 1.02 ? 1 : cover;
  return { unit: scale / ratio, size: [Math.round(w / scale), Math.round(h / scale)] as const };
}
