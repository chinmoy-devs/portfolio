'use client';

import { useEffect, useRef } from 'react';
import { MotionValue } from 'framer-motion';
import spots from '@/data/room-spots.json';
import { filmView } from '@/lib/filmView';
import { useDark, useMediaQuery, usePrefersReducedMotion } from '@/lib/motion/hooks';
import type { FilmEvent, FilmMessage } from './film.worker';

/** Upright screens get their own film. */
export const TALL = '(max-aspect-ratio: 4/5)';

type Props = {
  /** Runs from 0 to 1. */
  moment: MotionValue<number>;
  /** The thing in the room whose clip plays on top of the film. */
  clip: string | null;
  /** A thing that may be clicked next: its clip is fetched ahead. */
  warm: string | null;
  onEvent: (event: FilmEvent) => void;
};

/** The scroll film: the room by day, or by night in the dark theme. Browsers that cannot play it show the blue behind it. */
export function Film({ moment, clip, warm, onEvent }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<{ send: (message: FilmMessage) => void; file: (thing: string) => string } | null>(null);
  /** Removes the film that is about to be replaced. */
  const former = useRef<(() => void) | null>(null);
  const report = useRef(onEvent);
  const reduced = usePrefersReducedMotion();
  const tall = useMediaQuery(TALL);
  const dark = useDark();

  useEffect(() => {
    report.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const box = holder.current;
    if (reduced || !box || !('OffscreenCanvas' in window)) return;
    let timer = 0;
    let close = () => {};
    const open = () => {
      const canvas = document.createElement('canvas');
      if (!canvas.transferControlToOffscreen) return;
      canvas.className = 'film';
      const worker = new Worker(new URL('./film.worker.ts', import.meta.url), { type: 'module' });
      const send = (message: FilmMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
      const shape = tall ? 'tall' : 'wide';
      const measure = () => {
        const { size, zoom } = filmView(box.clientWidth, box.clientHeight, shape);
        send({ size, zoom });
      };
      const resize = new ResizeObserver(measure);
      const stop = moment.on('change', (value) => send({ moment: value }));
      const remove = () => {
        stop();
        resize.disconnect();
        const end = () => {
          worker.terminate();
          canvas.remove();
        };
        if (!canvas.isConnected) return end();
        // The last picture fades into the one below it
        const fade = canvas.animate({ opacity: [1, 0] }, { duration: 600, easing: 'ease-out' });
        fade.onfinish = fade.oncancel = end;
      };
      worker.onmessage = ({ data }: MessageEvent<FilmEvent>) => {
        if (data === 'ready') {
          canvas.dataset.ready = '';
          former.current?.();
          former.current = null;
        }
        report.current(data);
      };
      close = () => {
        worker.onmessage = null;
        player.current = null;
        // Its clip goes with it
        report.current('closed');
        report.current('loading');
        // Day turns into night, or the screen was turned: this film stays until the next one shows
        if (canvas.dataset.ready === undefined) remove();
        else {
          send({ freeze: true });
          former.current = remove;
        }
      };
      box.prepend(canvas);
      const offscreen = canvas.transferControlToOffscreen();
      const file = (path: string) => new URL(path, window.location.href).href;
      const room = `/film/room${dark ? '-night' : ''}`;
      measure();
      resize.observe(box);
      send({ moment: moment.get() });
      const fileOf = (thing: string) => file(`${room}-${thing}-${shape}.film`);
      const ahead = Object.keys(spots[shape]).map(fileOf);
      send({ canvas: offscreen, url: file(`${room}-${shape}.film`), robot: file(`/robots/room${dark ? '-night' : ''}.webp`), idle: fileOf('idle'), ahead }, [offscreen]);
      player.current = { send, file: fileOf };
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
      close();
    };
  }, [reduced, tall, dark, moment]);
  // Runs after the clean-up above, when the page is left
  useEffect(
    () => () => {
      former.current?.();
      former.current = null;
    },
    [reduced]
  );

  useEffect(() => {
    const { current } = player;
    if (warm) current?.send({ warm: current.file(warm) });
  }, [warm]);
  useEffect(() => {
    const { current } = player;
    if (current) current.send({ clip: clip && current.file(clip) });
    // No film here: the card does without the flight
    else report.current(clip ? 'arrived' : 'closed');
  }, [clip]);

  return <div ref={holder} className="film-box" aria-hidden="true" />;
}
