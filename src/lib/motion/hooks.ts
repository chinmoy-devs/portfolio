'use client';

import { RefObject, useState, useSyncExternalStore } from 'react';
import {
  MotionStyle,
  MotionValue,
  UseScrollOptions,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ease, seg } from './math';
import { scrollToStage } from './smoothScroll';

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** False on the server and during hydration, so the markup always matches. */
export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/** Whether the page is in its dark theme, which is a class on <html>. */
export const useDark = () =>
  useSyncExternalStore(
    (notify) => {
      const watch = new MutationObserver(notify);
      watch.observe(document.documentElement, { attributeFilter: ['class'] });
      return () => watch.disconnect();
    },
    () => document.documentElement.classList.contains('dark'),
    () => true
  );

/** CSS variables for `style`, plain or animated. */
export const vars = (values: Record<`--${string}`, string | number | MotionValue<number> | MotionValue<string>>) =>
  values as MotionStyle;

/**
 * Scroll progress of a section. With reduced motion it is frozen at `restAt`,
 * so everything built on it shows its resting layout.
 */
export function useStageProgress(
  target: RefObject<HTMLElement | null>,
  offset: UseScrollOptions['offset'] = ['start start', 'end end'],
  restAt = 1
): MotionValue<number> {
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset });
  // The function keeps Motion from handing ranges to native scroll timelines, which snap back at the ends
  const live = useTransform(scrollYProgress, (p) => p);
  const rest = useMotionValue(restAt);
  return reduced ? rest : live;
}

const START = 0.04;
const END = 0.96;
/** Share of a step that is spent moving. The rest is a pause to read. */
const MOVE = 0.66;

/** Scroll story with one stop per item. `position` runs from 0 to count - 1 and rests on every item. */
export function useStory(ref: RefObject<HTMLElement | null>, count: number) {
  const reduced = usePrefersReducedMotion();
  const [reached, setReached] = useState(0);
  const [chosen, setChosen] = useState(0);
  const progress = useStageProgress(ref);
  const step = (END - START) / (count - 0.5);
  const from = (k: number) => START + (k + 0.4) * step;

  const scrolled = useTransform(progress, (p) => {
    let position = 0;
    for (let k = 0; k < count - 1; k++) position += seg(p, from(k), from(k) + MOVE * step, ease.inOut);
    return position;
  });
  const picked = useMotionValue(0);
  useMotionValueEvent(scrolled, 'change', (p) => setReached(Math.round(p)));

  const goTo = (i: number) => {
    if (reduced) {
      picked.set(i);
      setChosen(i);
    } else scrollToStage(ref.current, i === 0 ? 0 : from(i - 1) + MOVE * step + 0.01);
  };
  return { position: reduced ? picked : scrolled, active: reduced ? chosen : reached, goTo };
}
