'use client';

import { RefObject, useEffect, useRef } from 'react';
import { MotionValue } from 'framer-motion';
import { useMediaQuery, usePrefersReducedMotion } from '@/lib/motion/hooks';
import type { SwarmMessage } from './swarm.worker';

/** More pixels than this take too long to draw. */
const PIXELS = 1.9e6;

/** The live particles. `stage` is the element whose pointer they answer to. */
export function Swarm({ position, stage }: { position: MotionValue<number>; stage: RefObject<HTMLElement | null> }) {
  const holder = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const tall = useMediaQuery('(max-width: 767px)');

  useEffect(() => {
    const box = holder.current;
    const area = stage.current;
    if (!box || !area || !('OffscreenCanvas' in window)) return;
    let close = () => {};
    const open = () => {
      const canvas = document.createElement('canvas');
      if (!canvas.transferControlToOffscreen) return;
      box.replaceChildren(canvas);
      const worker = new Worker(new URL('./swarm.worker.ts', import.meta.url), { type: 'module' });
      const send = (message: SwarmMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
      worker.onmessage = () => (canvas.dataset.ready = '');
      const offscreen = canvas.transferControlToOffscreen();
      send({ canvas: offscreen, tall, calm: reduced }, [offscreen]);

      let ratio = 1;
      const size = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = box;
        if (!w || !h) return;
        ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(PIXELS / (w * h)));
        send({ width: Math.round(w * ratio), height: Math.round(h * ratio) });
      });
      size.observe(box);
      const sight = new IntersectionObserver(([entry]) => send({ visible: entry.isIntersecting }));
      sight.observe(box);
      send({ position: position.get() });
      const stop = position.on('change', (value) => send({ position: value }));

      const at = (e: PointerEvent): [number, number] => {
        const rect = box.getBoundingClientRect();
        return [(e.clientX - rect.left) * ratio, (e.clientY - rect.top) * ratio];
      };
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') send({ pointer: at(e) });
      };
      const leave = () => send({ pointer: null });
      const press = (e: MouseEvent) => {
        if (!(e.target as Element).closest('button')) send({ burst: at(e as PointerEvent) });
      };
      area.addEventListener('pointermove', move, { passive: true });
      area.addEventListener('pointerleave', leave);
      area.addEventListener('click', press);
      close = () => {
        area.removeEventListener('pointermove', move);
        area.removeEventListener('pointerleave', leave);
        area.removeEventListener('click', press);
        size.disconnect();
        sight.disconnect();
        stop();
        worker.terminate();
        box.replaceChildren();
      };
    };
    // Built shortly before it is needed
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        open();
      },
      { rootMargin: '150% 0px' }
    );
    near.observe(box);
    return () => {
      near.disconnect();
      close();
    };
  }, [reduced, tall, position, stage]);

  return <div ref={holder} className="swarm" aria-hidden="true" />;
}
