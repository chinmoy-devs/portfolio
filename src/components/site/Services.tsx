'use client';

import { useRef } from 'react';
import { useTransform } from 'framer-motion';
import { SERVICES } from '@/data/profile';
import { useStageProgress, useStory } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import { Swarm } from './Swarm';
import './services.css';

/** One swarm of particles that builds something for every service and flies apart in between. */
export function Services() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { position, active, goTo } = useStory(section, SERVICES.length);
  const entrance = useStageProgress(section, ['start 0.75', 'start start']);
  // Below zero the swarm is still a loose cloud
  const shape = useTransform([position, entrance], ([p, e]: number[]) => p + e - 1);

  return (
    <section ref={section} id="services" className="services" aria-labelledby="services-title">
      <div ref={stage} className="services-stage" style={{ '--tone': SERVICES[active].colour } as React.CSSProperties}>
        <Swarm position={shape} stage={stage} />
        <div id="services-title" className="services-title">
          <RiseText text="What I do" className="display" />
        </div>
        <div className="services-list">
          {SERVICES.map((s, i) => (
            <article key={s.title} className="services-item" data-on={i === active || undefined} aria-hidden={i !== active}>
              <h3 className="display">{s.title}</h3>
              <p className="services-sub">{s.subtitle}</p>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
        <div className="story-dots">
          {SERVICES.map((s, i) => (
            <button key={s.title} type="button" aria-label={s.title} aria-pressed={i === active} onClick={() => goTo(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}
