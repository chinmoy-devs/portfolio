'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { PROFILE } from '@/data/profile';
import { ease, lerp, seg } from '@/lib/motion/math';
import { useStageProgress } from '@/lib/motion/hooks';
import './about.css';

const WORDS = PROFILE.intro.split(' ');

function Word({ word, index, progress }: { word: string; index: number; progress: MotionValue<number> }) {
  const at = 0.06 + (index / WORDS.length) * 0.72;
  const opacity = useTransform(progress, (p) => lerp(0.22, 1, seg(p, at, at + 0.07)));
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** Inside the triangle: the introduction lights up word by word while a robot flies past it. */
export function About() {
  const section = useRef<HTMLElement>(null);
  const progress = useStageProgress(section);
  const x = useTransform(progress, (p) => `${lerp(30, -78, seg(p, 0.02, 0.96, ease.linear))}vw`);
  const y = useTransform(progress, (p) => `${Math.sin(p * Math.PI * 2.5) * 7}svh`);
  const rotate = useTransform(progress, (p) => Math.sin(p * Math.PI * 2.5) * -14);

  return (
    <section ref={section} id="about" className="about" aria-labelledby="about-title">
      <div className="about-stage">
        <h2 id="about-title" className="sr-only">
          About {PROFILE.name}
        </h2>
        <p className="about-text display">
          {WORDS.map((word, i) => (
            <Word key={i} word={word} index={i} progress={progress} />
          ))}
        </p>
        <motion.div className="about-robot" style={{ x, y, rotate }} aria-hidden="true">
          <Image src="/robots/blue-3.webp" alt="" width={280} height={280} />
        </motion.div>
      </div>
    </section>
  );
}
