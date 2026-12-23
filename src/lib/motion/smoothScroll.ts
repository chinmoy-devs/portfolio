import type Lenis from 'lenis';

/** The one Lenis instance, registered by <SmoothScroll />. Null with reduced motion. */
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};

/** Holds the page still, e.g. behind the open menu. */
export const holdScroll = (hold: boolean) => (hold ? instance?.stop() : instance?.start());

export function smoothScrollTo(target: number | string) {
  const top =
    typeof target === 'number'
      ? target
      : (document.querySelector(target)?.getBoundingClientRect().top ?? 0) + window.scrollY;
  if (instance) instance.scrollTo(top, { duration: 1.4, force: true });
  else window.scrollTo({ top });
}

/** Scrolls to a 0-1 progress point of a tall section that holds a sticky stage. */
export function scrollToStage(section: HTMLElement | null, progress: number) {
  if (!section) return;
  const top = section.getBoundingClientRect().top + window.scrollY;
  smoothScrollTo(top + progress * (section.offsetHeight - window.innerHeight));
}
