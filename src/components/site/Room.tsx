'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Hand, X } from 'lucide-react';
import { filmView } from '@/lib/filmView';
import spots from '@/data/room-spots.json';
import { useMediaQuery } from '@/lib/motion/hooks';
import { clamp, lerp } from '@/lib/motion/math';
import { TALL } from './Film';
import { THINGS } from './RoomCards';
import './room.css';

/** A tap this close to the middle of a thing means that thing, however small it is. In pixels. */
const FINGER = 24;

type Spot = { name: string; x: number; y: number; path: string };

/** The point inside an outline that is farthest from its edge: there the label sits on the thing itself. */
function heart(points: number[]) {
  const corners = points.flatMap((x, i) => (i % 2 ? [] : [[x, points[i + 1]]]));
  const [xs, ys] = [0, 1].map((axis) => corners.map((corner) => corner[axis]));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, room: -1 };
  const STEPS = 18;
  for (let i = 1; i < STEPS; i++)
    for (let j = 1; j < STEPS; j++) {
      const [x, y] = [lerp(x0, x1, i / STEPS), lerp(y0, y1, j / STEPS)];
      let inside = false;
      let room = Infinity;
      corners.forEach(([ax, ay], k) => {
        const [bx, by] = corners[(k + 1) % corners.length];
        if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
        const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
        room = Math.min(room, Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t)));
      });
      if (inside && room > best.room) best = { x, y, room };
    }
  return { x: Math.round(best.x), y: Math.round(best.y) };
}

/** Outlines of what can be seen of every thing, traced by tools/film. The largest piece comes first and gets the label. */
const read = (outlines: Record<string, number[][]>): Spot[] =>
  Object.entries(outlines)
    .filter(([name]) => THINGS[name])
    .map(([name, loops]) => ({ name, ...heart(loops[0]), path: loops.map((points) => `M${points.join(' ')}Z`).join('') }));

type Props = {
  /** The film stands still and the room can be used. */
  active: boolean;
  /** The thing that was clicked. */
  open: string | null;
  /** Its clip is on its way, and its camera is there. */
  state: 'waiting' | 'flying' | 'there' | 'leaving' | null;
  onOpen: (thing: string) => void;
  onWarm: (thing: string) => void;
  onClose: () => void;
  onTour: () => void;
};

/** Everything in the room can be clicked: outlines and labels on top of the film, and the card that tells about a thing. */
export function Room({ active, open, state, onOpen, onWarm, onClose, onTour }: Props) {
  const tall = useMediaQuery(TALL);
  const shape = tall ? 'tall' : 'wide';
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 1920, h: 1080, unit: 1 });
  useEffect(() => {
    const { current } = box;
    if (!current) return;
    const resize = new ResizeObserver(() => {
      const [w, h] = [current.clientWidth, current.clientHeight];
      setView({ w, h, unit: filmView(w, h, shape).unit });
    });
    resize.observe(current);
    return () => resize.disconnect();
  }, [shape]);
  const things = useMemo(() => read(spots[shape]), [shape]);
  const [over, setOver] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const usable = active && !open;
  const card = open && state === 'there' ? THINGS[open] : null;

  useEffect(() => {
    if (!open) {
      // Back to where the keyboard was
      if (last.current && document.activeElement === document.body) document.getElementById(`room-${last.current}`)?.focus({ preventScroll: true });
      last.current = null;
      return;
    }
    last.current = open;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (card) sheet.current?.focus({ preventScroll: true });
  }, [card]);

  /** Small things win over the large ones they stand in front of. */
  const find = (e: React.MouseEvent) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    const hit = (e.target as Element).getAttribute('data-thing');
    // Labels stay on the screen (room.css), also when their thing is cut off by its edge
    const edge = (view.w / 2 - 18) / view.unit;
    const [closest] = things.map(({ name, x, y }) => ({ name, d: Math.hypot(clamp(x, -edge, edge) - at.x, y - at.y) * matrix.a })).sort((a, b) => a.d - b.d);
    const size = (name: string) => {
      const box = svg.current!.querySelector<SVGPathElement>(`[data-thing="${name}"]`)!.getBoundingClientRect();
      return Math.min(box.width, box.height);
    };
    return closest.d < FINGER && (!hit || size(closest.name) < FINGER * 2) ? closest.name : hit;
  };
  const place = (x: number, y: number) => ({ '--x': x, '--y': y }) as React.CSSProperties;

  return (
    <div ref={box} className="room" data-usable={usable || undefined} style={{ '--u': `${view.unit}px` } as React.CSSProperties}>
      <svg
        ref={svg}
        viewBox={[-view.w / 2, -view.h / 2, view.w, view.h].map((v) => v / view.unit).join(' ')}
        aria-hidden="true"
        className="room-spots"
        data-over={over ? '' : undefined}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || !usable) return;
          const name = find(e);
          if (name !== over) {
            setOver(name);
            if (name) onWarm(name);
          }
        }}
        onPointerLeave={() => setOver(null)}
        onPointerDown={(e) => {
          const name = usable && find(e);
          if (name) onWarm(name);
        }}
        onClick={(e) => {
          const name = usable && find(e);
          if (!name) return;
          setOver(null);
          onOpen(name);
        }}
      >
        {things.map(({ name, path }) => (
          <path key={name} d={path} data-thing={name} data-on={(usable && over === name) || (open === name && state === 'waiting') || undefined} />
        ))}
      </svg>

      <ul className="room-labels" inert={!usable}>
        {things.map(({ name, x, y }, i) => (
          <li key={name} style={place(x, y)} data-on={over === name || undefined}>
            <i style={{ animationDelay: `${(i % 5) * -0.5}s` }} />
            <button
              id={`room-${name}`}
              type="button"
              onClick={() => onOpen(name)}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) setOver(name);
              }}
              onBlur={() => setOver(null)}
              onPointerEnter={() => onWarm(name)}
            >
              {THINGS[name].label}
            </button>
          </li>
        ))}
      </ul>
      <p className="room-hint" aria-hidden="true">
        <Hand size={19} />
        {tall ? 'Tap' : 'Click'} anything in the room
      </p>

      <AnimatePresence>
        {card && (
          <motion.div
            key={open}
            ref={sheet}
            tabIndex={-1}
            role="dialog"
            aria-label={card.title}
            className="room-card"
            data-lenis-prevent
            style={{ '--edge': card.colour } as React.CSSProperties}
            initial="closed"
            animate="open"
            exit="gone"
            variants={{
              closed: tall ? { y: '104%' } : { x: 90, opacity: 0, rotate: 5, scale: 0.86 },
              open: {
                x: 0,
                y: 0,
                opacity: 1,
                rotate: 0,
                scale: 1,
                transition: { type: 'spring', stiffness: 210, damping: 22, delayChildren: 0.1, staggerChildren: 0.055 },
              },
              gone: { ...(tall ? { y: '104%' } : { x: 70, opacity: 0, rotate: 3 }), transition: { duration: 0.24, ease: 'easeIn' } },
            }}
          >
            <button type="button" className="icon-button room-close" aria-label="Back to the room" onClick={onClose}>
              <X size={24} aria-hidden="true" />
            </button>
            <motion.h2
              className="display"
              variants={{ closed: { opacity: 0, y: 26 }, open: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } } }}
            >
              {card.title}
            </motion.h2>
            <card.Body onTour={onTour} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
