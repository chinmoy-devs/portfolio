'use client';

import { RefObject, useEffect, useRef } from 'react';
import Image from 'next/image';
import type { MotionValue } from 'framer-motion';
import { PROFILE } from '@/data/profile';
import { usePrefersReducedMotion } from '@/lib/motion/hooks';
import { CRUMBLE, FACE, FACES } from './cubeFace';
import type { CubesEvent, CubesMessage } from './cubes.worker';

/** The ways to fall apart: see cubes.worker.ts. */
const MOVES = 4;

/** Pixels across a photograph on the cubes. */
const SHARP = 1024;

type Props = {
  /** Every new number takes the portrait apart once more, and builds the other one. */
  turn: number;
  /** Whether the cubes are in their places, so the photograph covers them. */
  whole: boolean;
  /** From 0 to 1: how far the scroll has thrown the cubes apart. */
  burst: MotionValue<number>;
  /** Whether any of it can be seen. */
  visible: boolean;
  /** The part of the page on which the mouse moves the cubes. */
  area: RefObject<HTMLElement | null>;
  onEvent: (event: CubesEvent) => void;
};

/** The portrait, made of thousands of cubes that fly apart and come together as the other one. Without WebGL it is just the photographs. */
export function Cubes({ turn, whole, burst, visible, area, onEvent }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const post = useRef<((message: CubesMessage) => void) | null>(null);
  const report = useRef(onEvent);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    report.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const box = holder.current;
    const frame = photo.current;
    const imgs = [...(frame?.querySelectorAll('img') ?? [])];
    const section = area.current;
    if (reduced || !box || !frame || !section) return;
    let gone = false;
    let close = () => {};
    const open = async () => {
      const canvas = document.createElement('canvas');
      if (!('OffscreenCanvas' in window) || !canvas.transferControlToOffscreen) throw new Error('no canvas for a worker');
      const faces = await Promise.all(
        imgs.map(async (img) => {
          await img.decode();
          return createImageBitmap(img, { resizeWidth: SHARP, resizeHeight: Math.round((SHARP * img.naturalHeight) / img.naturalWidth), resizeQuality: 'high' });
        })
      );
      if (gone) return;
      const worker = new Worker(new URL('./cubes.worker.ts', import.meta.url), { type: 'module' });
      const send = (message: CubesMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
      worker.onmessage = ({ data }: MessageEvent<CubesEvent>) => report.current(data);
      canvas.className = 'cubes';
      box.append(canvas);
      const offscreen = canvas.transferControlToOffscreen();
      send({ canvas: offscreen, faces }, [offscreen, ...faces]);
      let middle = { x: 0, y: 0, unit: 1 };
      const measure = () => {
        const { clientWidth: w, clientHeight: h } = box;
        const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h)));
        middle = { x: frame.offsetLeft + frame.offsetWidth / 2, y: frame.offsetTop + frame.offsetHeight / 2, unit: frame.offsetWidth / FACE };
        send({ width: Math.round(w * scale), height: Math.round(h * scale), x: middle.x * scale, y: middle.y * scale, unit: middle.unit * scale });
      };
      const resize = new ResizeObserver(measure);
      resize.observe(box);
      resize.observe(frame);
      const stop = burst.on('change', (value) => send({ burst: value }));
      send({ burst: burst.get() });
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const { left, top } = box.getBoundingClientRect();
        const [x, y] = [e.clientX - left - middle.x, e.clientY - top - middle.y];
        send({ pointer: [x / middle.unit, -y / middle.unit] });
        // The photograph opens there, down to its cubes
        frame.style.setProperty('--hx', `${x + frame.offsetWidth / 2}px`);
        frame.style.setProperty('--hy', `${y + frame.offsetHeight / 2}px`);
        const over = Math.abs(x) < middle.unit * 1.1 && Math.abs(y) < middle.unit * 1.1;
        frame.style.setProperty('--hole', over ? `${middle.unit * 0.2}px` : '0px');
      };
      const leave = () => {
        send({ pointer: null });
        frame.style.setProperty('--hole', '0px');
      };
      section.addEventListener('pointermove', move);
      section.addEventListener('pointerleave', leave);
      post.current = send;
      close = () => {
        stop();
        resize.disconnect();
        section.removeEventListener('pointermove', move);
        section.removeEventListener('pointerleave', leave);
        post.current = null;
        worker.terminate();
        canvas.remove();
      };
    };
    // React mounts twice in development, and the first mount should not start anything
    const timer = window.setTimeout(() => {
      open().catch(() => !gone && report.current('failed'));
    }, 30);
    return () => {
      gone = true;
      clearTimeout(timer);
      close();
    };
  }, [reduced, burst, area]);

  useEffect(() => {
    if (turn) post.current?.({ move: (turn - 1) % MOVES, face: turn % FACES.length });
  }, [turn]);
  useEffect(() => post.current?.({ visible }), [visible]);

  // Until the cubes are complete, the photograph that goes is still the old one
  const face = (whole || !turn ? turn : turn - 1) % FACES.length;
  return (
    <div ref={holder} className="hero-cubes">
      <div ref={photo} className="hero-me" data-whole={whole} style={{ '--crumble': CRUMBLE } as React.CSSProperties}>
        {FACES.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={`Portrait of ${PROFILE.name}`}
            width={1100}
            height={1065}
            preload={i === 0}
            loading={i ? 'eager' : undefined}
            sizes="(max-width: 767px) 80vw, 38vw"
            data-shown={i === face}
          />
        ))}
      </div>
    </div>
  );
}
