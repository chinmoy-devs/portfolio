'use client';

import { useEffect, useRef } from 'react';
import { MotionValue } from 'framer-motion';
import { useMediaQuery, usePrefersReducedMotion } from '@/lib/motion/hooks';
import type { FilmMessage } from './film.worker';

/** The scroll film. `moment` runs from 0 to 1. Browsers that cannot play it show the blue behind it. */
export function Film({ moment }: { moment: MotionValue<number> }) {
  const holder = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const tall = useMediaQuery('(max-aspect-ratio: 4/5)');

  useEffect(() => {
    const box = holder.current;
    if (reduced || !box || !('OffscreenCanvas' in window)) return;
    let worker: Worker | undefined;
    let timer = 0;
    let stop = () => {};
    const open = () => {
      const canvas = document.createElement('canvas');
      if (!canvas.transferControlToOffscreen) return;
      canvas.className = 'film';
      box.replaceChildren(canvas);
      const player = new Worker(new URL('./film.worker.ts', import.meta.url), { type: 'module' });
      worker = player;
      const send = (message: FilmMessage, transfer: Transferable[] = []) => player.postMessage(message, transfer);
      player.onmessage = () => (canvas.dataset.ready = '');
      const offscreen = canvas.transferControlToOffscreen();
      const file = (path: string) => new URL(path, window.location.href).href;
      send({ moment: moment.get() });
      send({ canvas: offscreen, url: file(`/film/${tall ? 'tall' : 'wide'}.film`), robot: file('/robots/blue-1.webp') }, [offscreen]);
      stop = moment.on('change', (value) => send({ moment: value }));
    };
    // After the first picture of the page, so the film never holds it up. A moment later
    // still: React mounts twice in development, and the first mount should not load anything
    const start = () => {
      timer = window.setTimeout(open, 50);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      clearTimeout(timer);
      stop();
      worker?.terminate();
      box.replaceChildren();
    };
  }, [reduced, tall, moment]);

  return <div ref={holder} className="film-box" aria-hidden="true" />;
}
