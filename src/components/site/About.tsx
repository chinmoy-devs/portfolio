'use client';

import { MotionValue, motion, useTransform } from 'framer-motion';
import { PROFILE } from '@/data/profile';
import { clamp, ease, seg } from '@/lib/motion/math';
import './about.css';

/** Share of the hero's scroll in which the introduction flies past, and when the portrait stands. */
const TALK = [0.335, 0.61] as const;
const FACE = [0.75, 0.837] as const;

function Line({ text, index, progress }: { text: string; index: number; progress: MotionValue<number> }) {
  const span = (TALK[1] - TALK[0]) / PROFILE.introLines.length;
  const from = TALK[0] + index * span;
  const d = useTransform(progress, (p) => clamp((p - from) / span, -0.2, 1.2));
  // Comes from far down the tunnel, slows down to be read, then rushes past
  const scale = useTransform(d, (v) => 0.18 + 0.82 * seg(v, -0.2, 0.34, ease.out) + 0.12 * v + 3.4 * seg(v, 0.78, 1.2, ease.in3));
  const opacity = useTransform(d, (v) => seg(v, -0.02, 0.14) * (1 - seg(v, 0.84, 1)));
  const x = useTransform(d, (v) => `${(index % 2 ? 1 : -1) * (6 * (1 - seg(v, -0.2, 0.34, ease.out)) + 26 * seg(v, 0.78, 1.2, ease.in3))}vw`);
  const visibility = useTransform(opacity, (v) => (v > 0 ? 'visible' : 'hidden'));
  return (
    <motion.p className="about-line display" style={{ scale, opacity, x, visibility }}>
      <span>{text}</span>
    </motion.p>
  );
}

/** The introduction inside the film: line after line comes down the tunnel, then his name next to the portrait. */
export function About({ progress }: { progress: MotionValue<number> }) {
  const [first, last] = PROFILE.name.split(' ');
  const show = useTransform(progress, (p) => seg(p, FACE[0], FACE[0] + 0.035, ease.out) * (1 - seg(p, FACE[1], FACE[1] + 0.03)));
  const left = useTransform(show, (v) => `${(v - 1) * 9}vw`);
  const right = useTransform(show, (v) => `${(1 - v) * 9}vw`);
  return (
    <div aria-hidden="true" className="about-lines">
      {PROFILE.introLines.map((text, i) => (
        <Line key={text} text={text} index={i} progress={progress} />
      ))}
      <motion.div className="about-name" style={{ opacity: show }}>
        <motion.p className="display" style={{ x: left }}>
          {first}
        </motion.p>
        <motion.p className="display" style={{ x: right }}>
          {last}
        </motion.p>
      </motion.div>
    </div>
  );
}

/** The same introduction as plain text: for screen readers, and on the page when motion is reduced. */
export function PlainAbout() {
  return (
    <div id="about" className="about-plain">
      <h2 className="sr-only">About {PROFILE.name}</h2>
      <p>{PROFILE.introLines.join(' ')}</p>
    </div>
  );
}
