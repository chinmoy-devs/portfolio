export const THEME_KEY = 'portfolio-theme';

function flip() {
  const root = document.documentElement;
  const dark = root.classList.toggle('dark');
  root.style.colorScheme = dark ? 'dark' : 'light';
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // Private mode: the theme still changes, it just is not remembered
  }
}

/** Swaps light and dark. The new theme opens as a triangle from (x, y). */
export function toggleTheme(x: number, y: number) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) {
    flip();
    return;
  }
  const r = 3 * Math.hypot(window.innerWidth, window.innerHeight);
  const triangle = (s: number) =>
    `polygon(${x}px ${y - s}px, ${x + s * 0.87}px ${y + s * 0.5}px, ${x - s * 0.87}px ${y + s * 0.5}px)`;
  document
    .startViewTransition(flip)
    .ready.then(() =>
      document.documentElement.animate(
        { clipPath: [triangle(0), triangle(r)] },
        { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    // Skipped by the browser, e.g. in a hidden tab. The theme has changed all the same
    .catch(() => {});
}
