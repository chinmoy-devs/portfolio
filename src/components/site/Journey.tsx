'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useMotionValue, useMotionValueEvent, useScroll } from 'framer-motion';
import { TIMELINE } from '@/data/timeline';
import { clamp } from '@/lib/motion/math';
import { EASE_OUT, usePrefersReducedMotion } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './journey.css';

/** A soft S-curve through the points. It never turns back up, so every height has one place on it. */
const curve = (points: [number, number][]) =>
  points
    .map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      const [px, py] = points[i - 1];
      const middle = (py + y) / 2;
      return `C${px} ${middle} ${x} ${middle} ${x} ${y}`;
    })
    .join('');

/** The robot walks down a line that is drawn behind it, from one entry to the next. */
export function Journey() {
  const track = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const stops = useRef<[number, number][]>([]);
  const reduced = usePrefersReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0, d: '' });
  const [reached, setReached] = useState(-1);
  const { scrollY } = useScroll();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const drawn = useMotionValue(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      // Offsets, not boxes: a stop that is scaled up must not move the line
      stops.current = [...el.querySelectorAll<HTMLElement>('.journey-stop')].map((stop) => {
        const item = stop.offsetParent as HTMLElement | null;
        if (!item) return [0, 0]; // the page is not shown
        return [item.offsetLeft + stop.offsetLeft + stop.offsetWidth / 2, item.offsetTop + stop.offsetTop + stop.offsetHeight / 2];
      });
      const [first, second = first] = stops.current;
      const middle = (first[0] + second[0]) / 2;
      setSize({ width, height, d: curve([[middle, 0], ...stops.current, [middle, height]]) });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const place = () => {
    const el = track.current;
    const line = path.current;
    if (!el || !line || !size.d) return;
    const total = line.getTotalLength();
    const goal = reduced ? size.height : clamp(window.innerHeight * 0.55 - el.getBoundingClientRect().top, 0, size.height);
    let [low, high] = [0, total];
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      if (line.getPointAtLength(mid).y < goal) low = mid;
      else high = mid;
    }
    const at = line.getPointAtLength(low);
    const next = line.getPointAtLength(Math.min(total, low + 24));
    x.set(at.x);
    y.set(at.y);
    rotate.set(clamp((next.x - at.x) * 1.1, -22, 22));
    drawn.set(low / total);
    setReached(stops.current.filter(([, stopY]) => stopY <= at.y + 6).length - 1);
  };
  useMotionValueEvent(scrollY, 'change', place);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- place reads the newest size
  useEffect(place, [size, reduced]);

  return (
    <section id="experience" className="journey" aria-labelledby="journey-title">
      <div id="journey-title" className="journey-head">
        <RiseText text="Career & education" className="display section-title" />
      </div>
      <div ref={track} className="journey-track">
        <svg width={size.width} height={size.height} fill="none" aria-hidden="true">
          <path d={size.d} className="journey-line" />
          <motion.path ref={path} d={size.d} className="journey-line journey-line-done" style={{ pathLength: drawn }} />
        </svg>
        <motion.div className="journey-robot" style={{ x, y, rotate }} aria-hidden="true">
          <Image src="/robots/blue-1.webp" alt="" width={200} height={200} />
        </motion.div>
        <ol>
          {TIMELINE.map((item, i) => (
            <li key={item.id} data-reached={i <= reached}>
              <span className="journey-stop" aria-hidden="true" />
              <motion.article
                initial={{ opacity: 0, x: i % 2 ? -70 : 70 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.9, ease: EASE_OUT }}
              >
                <p className="journey-period">{item.period}</p>
                <h3 className="display">{item.role}</h3>
                <p className="journey-place">
                  {item.organization}, {item.location}
                </p>
                {item.description && <p>{item.description}</p>}
                {item.highlights && (
                  <details>
                    <summary>Highlights and skills</summary>
                    <ul>
                      {item.highlights.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    {item.skills && <p>{item.skills.join(', ')}</p>}
                  </details>
                )}
              </motion.article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
