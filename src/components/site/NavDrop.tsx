'use client';

import { ElementType, RefObject, useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/motion/hooks';

/** How far the drop hangs out of the bar, and half its width where it leaves the edge. */
const DEPTH = 22;
const HALF = 50;

/** The bar as a pill, with a drop hanging from its lower edge at `x`. */
function shape(w: number, h: number, x: number, depth: number, half: number, lean: number) {
  const r = h / 2;
  // Near a round end of the bar there is less room
  const before = Math.min(half, x - r);
  const after = Math.min(half, w - r - x);
  const tip = x + lean;
  const low = h + depth;
  return (
    `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${x + after}` +
    `C${x + after * 0.46} ${h} ${tip + after * 0.5} ${low} ${tip} ${low}C${tip - before * 0.5} ${low} ${x - before * 0.46} ${h} ${x - before} ${h}` +
    `H${r}A${r} ${r} 0 0 1 ${r} 0Z`
  );
}

/** The body of the bar. Its drop flows to `target`, a link in the bar, and is drawn in when there is none. */
export function NavDrop({ bar, target, icon: Icon, onClick }: { bar: RefObject<HTMLElement | null>; target: string | undefined; icon?: ElementType; onClick: () => void }) {
  const path = useRef<SVGPathElement>(null);
  const ball = useRef<HTMLButtonElement>(null);
  const reduced = usePrefersReducedMotion();
  /** Place and size of the drop, each on a spring. */
  const state = useRef({ x: -1, vx: 0, size: 0, vs: 0 });

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const s = state.current;
    let frame = 0;
    let last = 0;
    const aim = () => {
      const menu = el.querySelector<HTMLElement>('.nav-toggle');
      // On a phone there are no links, and the drop belongs to the menu
      const link = menu?.offsetWidth ? menu : target ? el.querySelector<HTMLElement>(`.nav-links [href="${target}"]`) : null;
      return link ? link.offsetLeft + link.offsetWidth / 2 : Math.max(0, s.x);
    };
    const step = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
      last = now;
      const x = aim();
      const size = target ? 1 : 0;
      if (reduced || s.x < 0 || (s.size < 0.02 && size)) {
        s.x = x;
        s.vx = 0;
      }
      if (reduced) s.size = size;
      s.vx += ((x - s.x) * 150 - s.vx * 17) * dt;
      s.x += s.vx * dt;
      s.vs += ((size - s.size) * 190 - s.vs * 15) * dt;
      s.size += s.vs * dt;
      const speed = Math.min(1, Math.abs(s.vx) / 1500);
      // On its way it is flat and wide, and trails a little behind
      const depth = Math.max(0, DEPTH * s.size * (1 - speed * 0.62));
      const { offsetWidth: w, offsetHeight: h } = el;
      path.current?.setAttribute('d', shape(w, h, s.x, depth, HALF * (1 + speed * 0.7), -Math.sign(s.vx) * speed * 26));
      if (ball.current) {
        const grow = Math.max(0, s.size) * (1 - speed * 0.25);
        ball.current.style.transform = `translate(${s.x - Math.sign(s.vx) * speed * 16}px, ${h + depth - DEPTH}px) scale(${grow * (1 + speed * 0.35)}, ${grow})`;
      }
      const still = Math.abs(x - s.x) < 0.1 && Math.abs(s.vx) < 2 && Math.abs(size - s.size) < 0.002 && Math.abs(s.vs) < 0.02;
      frame = still || reduced ? 0 : requestAnimationFrame(step);
      if (still) last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    wake();
    const watch = new ResizeObserver(wake);
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [bar, target, reduced]);

  return (
    <>
      <svg className="nav-body" aria-hidden="true">
        <path ref={path} />
      </svg>
      <button ref={ball} type="button" className="nav-ball" tabIndex={-1} aria-hidden="true" onClick={onClick}>
        {Icon && <Icon key={target} size={19} strokeWidth={2.3} />}
      </button>
    </>
  );
}
