'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { MotionValue, motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { TIMELINE, TimelineItem } from '@/data/timeline';
import { ease, seg } from '@/lib/motion/math';
import { useMediaQuery, usePrefersReducedMotion, useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import { GAP, HORIZON, LENS, readAt, roadAt, yearAt } from './road';
import type { RoadMessage } from './road.worker';
import { SiteLink } from './SiteLink';
import './journey.css';

const TALL = '(max-aspect-ratio: 1/1)';
/** From school to today. */
const STOPS = [...TIMELINE].reverse();
/** The empty road, the stops, and the sign to what comes next. */
const COUNT = STOPS.length + 2;

/** The road, drawn by a worker. */
function Road({ position }: { position: MotionValue<number> }) {
  const holder = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const tall = useMediaQuery(TALL);

  useEffect(() => {
    const box = holder.current;
    if (!box || reduced || !('OffscreenCanvas' in window)) return;
    let close = () => {};
    const open = () => {
      const canvas = document.createElement('canvas');
      if (!canvas.transferControlToOffscreen) return;
      box.replaceChildren(canvas);
      const worker = new Worker(new URL('./road.worker.ts', import.meta.url), { type: 'module' });
      const send = (message: RoadMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
      worker.onmessage = () => (canvas.dataset.ready = '');
      const offscreen = canvas.transferControlToOffscreen();
      send({ canvas: offscreen, tall, font: 'Arial, sans-serif' }, [offscreen]);
      send({ position: position.get() });
      const size = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = box;
        const ratio = Math.min(window.devicePixelRatio, 2);
        if (w && h) send({ width: w * ratio, height: h * ratio });
      });
      size.observe(box);
      const stop = position.on('change', (value) => send({ position: value }));
      close = () => {
        size.disconnect();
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
      { rootMargin: '120% 0px' }
    );
    near.observe(box);
    return () => {
      near.disconnect();
      close();
    };
  }, [reduced, tall, position]);

  return <div ref={holder} className="journey-road" aria-hidden="true" />;
}

/** A sign over the road. It comes from the horizon, stands still to be read, and passes overhead. */
function Sign({ position, stop, children }: { position: MotionValue<number>; stop: number; children: ReactNode }) {
  const tall = useMediaQuery(TALL);
  const read = readAt(tall);
  const depth = useTransform(position, (p) => read + (stop - p) * GAP);
  const transform = useTransform(depth, (d) => {
    if (d < 0.4) return 'none';
    const eye = position.get() * GAP;
    const [x, y] = roadAt(eye + d, eye);
    // Over the road from afar, and in the middle of the screen to be read
    const far = (LENS / d) * 100 * seg(d, read, read + 16);
    return `translate(${(x * far).toFixed(3)}svh, ${(-y * far).toFixed(3)}svh) scale(${(read / d).toFixed(4)})`;
  });
  const opacity = useTransform(depth, (d) => seg(d, read + 74, read + 44) * seg(d, read * 0.3, read * 0.62));
  const visibility = useTransform(opacity, (v) => (v > 0.01 ? 'visible' : 'hidden'));
  return (
    <motion.li className="journey-sign" style={{ transform, opacity, visibility, zIndex: COUNT - stop, transformOrigin: `50% ${HORIZON * 100}%` }}>
      <div className="journey-board">{children}</div>
    </motion.li>
  );
}

function Stop({ item }: { item: TimelineItem }) {
  return (
    <article>
      <p className="journey-period">{item.period}</p>
      <h3 className="display">{item.role}</h3>
      <p className="journey-place">
        {item.organization}, {item.location}
      </p>
      {item.description && <p>{item.description}</p>}
      {item.highlights && (
        <details data-lenis-prevent>
          <summary>Highlights and skills</summary>
          <ul>
            {item.highlights.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          {item.skills && <p>{item.skills.join(', ')}</p>}
        </details>
      )}
    </article>
  );
}

/** One wheel of the year counter. It turns when the wheel to its right goes from 9 to 0. */
function Wheel({ year, unit }: { year: MotionValue<number>; unit: number }) {
  const y = useTransform(year, (v) => {
    const whole = Math.floor(v / unit);
    const rest = (v % unit) - (unit - 1);
    return `${(-((whole % 10) + seg(rest, 0.65, 1, ease.inOut)) * 100) / 11}%`;
  });
  return (
    <span>
      <motion.b style={{ y }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit, i) => (
          <i key={i}>{digit}</i>
        ))}
      </motion.b>
    </span>
  );
}

/** A drive from the first school year to today: the signs over the road are the stops. */
export function Journey() {
  const section = useRef<HTMLElement>(null);
  const { position } = useStory(section, COUNT);
  const enter = useStageProgress(section, ['start 0.9', 'start start']);
  const leave = useStageProgress(section, ['end end', 'end 0.3'], 0);
  const year = useTransform(position, yearAt);
  const style = vars({
    // The road begins as a window and opens to the whole screen
    '--shut': useTransform([enter, leave], ([a, b]: number[]) => 1 - seg(a, 0.1, 1, ease.out) + seg(b, 0, 1, ease.in)),
    '--title': useTransform(position, (p) => 1 - seg(p, 0.05, 0.45)),
  });
  // An open list of highlights does not travel along
  useMotionValueEvent(position, 'change', (p) => {
    if (Math.abs(p - Math.round(p)) < 0.05) return;
    section.current?.querySelectorAll('details[open]').forEach((el) => el.removeAttribute('open'));
  });

  return (
    <section ref={section} id="experience" className="journey" aria-labelledby="journey-title">
      <motion.div className="journey-stage" style={style}>
        <Road position={position} />
        <div id="journey-title" className="journey-head">
          <RiseText text="Career & education" className="display section-title" />
        </div>
        <ol>
          {STOPS.map((item, i) => (
            <Sign key={item.id} position={position} stop={i + 1}>
              <Stop item={item} />
            </Sign>
          ))}
          <Sign position={position} stop={COUNT - 1}>
            <article>
              <p className="journey-period">Next stop</p>
              <h3 className="display">Your project</h3>
              <SiteLink href="/#contact" className="button">
                Start a project
              </SiteLink>
            </article>
          </Sign>
        </ol>
        <div className="journey-year display" aria-hidden="true">
          {[1000, 100, 10, 1].map((unit) => (
            <Wheel key={unit} year={year} unit={unit} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
