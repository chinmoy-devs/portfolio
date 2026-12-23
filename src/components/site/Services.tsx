'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { motion, useTransform } from 'framer-motion';
import { SERVICES } from '@/data/profile';
import { clamp } from '@/lib/motion/math';
import { useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './services.css';

/** A block with one service on each side. It rolls forward as the page scrolls. */
export function Services() {
  const section = useRef<HTMLElement>(null);
  const { position, active, goTo } = useStory(section, SERVICES.length);
  const entrance = useStageProgress(section, ['start end', 'start start']);
  const style = vars({
    '--roll': useTransform(position, (p) => `${p * 90}deg`),
    // The block backs off while it stands on its edge
    '--back': useTransform(position, (p) => Math.sin(clamp(p % 1) * Math.PI)),
    '--enter': useTransform(entrance, (p) => 1 - p),
  });

  return (
    <section ref={section} className="services" aria-labelledby="services-title">
      <motion.div className="services-stage" style={style}>
        <div id="services-title">
          <RiseText text="What I do" className="display services-title" />
        </div>
        <div className="services-scene">
          <div className="services-block">
            {SERVICES.map((s, i) => (
              <article
                key={s.title}
                className="services-face"
                aria-hidden={i !== active}
                style={{ '--i': i, background: s.face, color: s.ink } as React.CSSProperties}
              >
                <div>
                  <h3 className="display">{s.title}</h3>
                  <p className="services-sub">{s.subtitle}</p>
                  <p>{s.text}</p>
                </div>
                <Image src={`/robots/blue-${s.robot}.webp`} alt="" width={420} height={420} className="services-robot" />
              </article>
            ))}
          </div>
        </div>
        <div className="story-dots">
          {SERVICES.map((s, i) => (
            <button key={s.title} type="button" aria-label={s.title} aria-pressed={i === active} onClick={() => goTo(i)} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
