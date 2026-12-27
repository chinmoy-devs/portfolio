'use client';

import { RefObject, useEffect, useRef } from 'react';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { usePrefersReducedMotion, useStory, vars } from '@/lib/motion/hooks';
import { ease, seg } from '@/lib/motion/math';
import { SERVICES } from '@/data/profile';
import { CableDemos } from './CableDemo';
import { SiteLink } from './SiteLink';
import type { CableMessage } from './cable.worker';
import './cable.css';

/** More pixels than this take too long to draw. */
const PIXELS = 2.4e6;

/** What stands below the drawings, in the order of cableShapes.ts. The last one stays while the plug goes in. */
const CHAPTERS: { title: string; subtitle?: string; text: string; colour: string }[] = [
  { title: 'What I do', text: 'Follow the line, from the first code to the last screen.', colour: '#028bef' },
  ...SERVICES,
  { title: 'All from one developer', text: 'Then it goes live. Your end of the line is right here.', colour: '#028bef' },
];
/** One stop more than chapters: the plug in the socket. */
const STOPS = CHAPTERS.length + 1;
/** The cable has the colour of its chapter, and is light where the desk turns blue. */
const TONES = [...CHAPTERS.map(({ colour }) => colour), '#bfe3ff'].map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255));

function Desk({ position, stage }: { position: MotionValue<number>; stage: RefObject<HTMLElement | null> }) {
  const holder = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const box = holder.current;
    const area = stage.current;
    if (!box || !area || !('OffscreenCanvas' in window)) return;
    let close = () => {};
    const open = () => {
      const canvas = document.createElement('canvas');
      if (!canvas.transferControlToOffscreen) return;
      box.replaceChildren(canvas);
      const worker = new Worker(new URL('./cable.worker.ts', import.meta.url), { type: 'module' });
      const send = (message: CableMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
      worker.onmessage = () => (canvas.dataset.ready = '');
      const offscreen = canvas.transferControlToOffscreen();
      send({ canvas: offscreen, calm: reduced, tones: TONES }, [offscreen]);

      const size = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = box;
        if (!w || !h) return;
        const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(PIXELS / (w * h)));
        send({ width: Math.round(w * ratio), height: Math.round(h * ratio) });
      });
      size.observe(box);
      // The name is written when most of the desk can be seen
      const sight = new IntersectionObserver(([entry]) => send({ visible: entry.isIntersecting }), { rootMargin: '-35% 0px 0px' });
      sight.observe(box);
      send({ position: position.get() });
      const stop = position.on('change', (value) => send({ position: value }));
      const at = (e: MouseEvent): [number, number] => {
        const rect = box.getBoundingClientRect();
        return [((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2];
      };
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') send({ pointer: at(e) });
      };
      const press = (e: MouseEvent) => {
        if (!(e.target as Element).closest('a, button')) send({ burst: at(e) });
      };
      const leave = () => send({ pointer: null });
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
  }, [reduced, position, stage]);

  return <div ref={holder} className="cable-desk" aria-hidden="true" />;
}

/** One cable that writes the name, becomes a drawing for every service, and is plugged in at the end. */
export function Cable() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { position, active, goTo } = useStory(section, STOPS);
  const chapter = Math.min(active, CHAPTERS.length - 1);
  // From the plug on, blue floods the desk
  const style = vars({
    '--tone': active === STOPS - 1 ? '#fff' : CHAPTERS[chapter].colour,
    '--wave': useTransform(position, (p) => seg(p, STOPS - 1.32, STOPS - 1, ease.in)),
    '--spark': useTransform(position, (p) => seg(p, STOPS - 1.36, STOPS - 1.32) * (1 - seg(p, STOPS - 1.32, STOPS - 1.12))),
  });

  return (
    <section ref={section} id="services" className="cable" aria-label="What I do">
      <motion.div ref={stage} className="cable-stage" style={style}>
        <div className="cable-wave" />
        <Desk position={position} stage={stage} />
        <CableDemos service={chapter - 1} live={active === STOPS - 1} />
        <div className="cable-text">
          {CHAPTERS.map(({ title, subtitle, text }, i) => (
            <article key={title} data-on={i === chapter || undefined} data-gone={i < chapter || undefined} aria-hidden={i !== chapter}>
              <h2 className="display">{title}</h2>
              {subtitle && <p className="cable-sub">{subtitle}</p>}
              <p>{text}</p>
              {i === CHAPTERS.length - 1 && (
                <SiteLink href="/#contact" className="button">
                  Start a project
                </SiteLink>
              )}
            </article>
          ))}
        </div>
        <div className="cable-dots">
          {CHAPTERS.map(({ title }, i) => (
            <button key={title} type="button" aria-label={title} aria-pressed={i === chapter} onClick={() => goTo(i)} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
