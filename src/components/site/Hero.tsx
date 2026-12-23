'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useMotionValueEvent, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, Download } from 'lucide-react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { PROFILE } from '@/data/profile';
import { clamp, ease, lerp, seg } from '@/lib/motion/math';
import { usePrefersReducedMotion, useStageProgress, vars } from '@/lib/motion/hooks';
import { Magnetic } from '@/components/motion/Magnetic';
import { About, PlainAbout } from './About';
import { Film } from './Film';
import { SiteLink } from './SiteLink';
import './hero.css';

const NAME = [...'CHINMOY'];
/** Starts halfway along the base: the ends of a drawn line do not join, and there that cannot be seen. */
const TRIANGLE = 'M768 968H191L768 68 1345 968Z';
const FLOAT = { stiffness: 60, damping: 18 };

const SOCIALS = [
  ['GitHub', PROFILE.github, FaGithub],
  ['LinkedIn', PROFILE.linkedin, FaLinkedin],
  ['WhatsApp', `https://wa.me/${PROFILE.whatsapp}`, FaWhatsapp],
] as const;

/** Share of the scroll that opens the portal. The rest is the film. */
const OPENING = 0.2;
/** [scroll, moment of the film]. It almost stands still while the portrait is complete. */
const CUES = [[0.02, 0], [0.5, 0.52], [0.71, 0.79], [0.81, 0.845], [0.97, 1]];
const momentAt = (p: number) => {
  const k = Math.max(1, CUES.findIndex(([at], i) => i === CUES.length - 1 || p < at));
  const [[a, from], [b, to]] = [CUES[k - 1], CUES[k]];
  return lerp(from, to, clamp((p - a) / (b - a)));
};

/**
 * The neon triangle is a portal: it grows until the page is inside it, a film flies on
 * from there, and a second triangle opens onto the rest of the page.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const scroll = useStageProgress(section, ['start start', 'end end'], 0);
  const progress = useTransform(scroll, (p) => clamp(p / OPENING));
  const moment = useTransform(scroll, momentAt);
  // Shapes that cost a lot to paint are only there while they can be seen
  const [part, setPart] = useState<'opening' | 'film' | 'exit'>('opening');
  useMotionValueEvent(scroll, 'change', (p) => setPart(p < OPENING ? 'opening' : p < 0.87 ? 'film' : 'exit'));
  const mouseX = useSpring(0, FLOAT);
  const mouseY = useSpring(0, FLOAT);

  const stage = vars({
    '--copy': useTransform(progress, (p) => seg(p, 0.02, 0.24)),
    '--part': useTransform(progress, (p) => seg(p, 0.04, 0.55, ease.in)),
    '--fly': useTransform(progress, (p) => seg(p, 0.06, 0.5, ease.in)),
    '--sink': useTransform(progress, (p) => seg(p, 0.16, 0.56, ease.in)),
    '--fill': useTransform(progress, (p) => seg(p, 0.03, 0.2)),
    '--grow': useTransform(progress, (p) => 1 + 9 * seg(p, 0.3, 0.92, ease.in3)),
    '--still': useTransform(progress, (p) => 1 - seg(p, 0.3, 0.8)),
    '--exit': useTransform(scroll, (p) => seg(p, 0.87, 1, ease.in3)),
    '--mx': mouseX,
    '--my': mouseY,
  });

  return (
    <section
      ref={section}
      className="hero"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse') return;
        mouseX.set((e.clientX / window.innerWidth) * 2 - 1);
        mouseY.set((e.clientY / window.innerHeight) * 2 - 1);
      }}
    >
      <motion.div className="hero-stage" data-part={part} style={stage}>
        <h1 className="hero-name">
          <span className="sr-only">{PROFILE.name}</span>
          {NAME.map((letter, i) => (
            <span key={i} aria-hidden="true" style={{ '--k': i - 3 } as React.CSSProperties}>
              <b style={{ animationDelay: `${0.1 + Math.abs(i - 3) * 0.07}s` }}>{letter}</b>
            </span>
          ))}
        </h1>

        <div className="hero-fill">
          <Film moment={moment} />
        </div>
        <div className="hero-frame">
          <svg viewBox="0 0 1536 1024" fill="none" aria-hidden="true" className="hero-triangle">
            <path d={TRIANGLE} pathLength="1" className="hero-neon" />
            <path d={TRIANGLE} pathLength="1" className="hero-core" />
          </svg>
          <div className="hero-me">
            <Image
              src="/hero-image/chinmoy-blue.webp"
              alt="Portrait of Chinmoy Datta"
              width={660}
              height={848}
              preload
              sizes="(max-width: 767px) 60vw, 50vw"
            />
          </div>
        </div>

        {[1, 2, 3, 4].map((n) => (
          <div key={n} className={`hero-robot hero-robot-${n}`} aria-hidden="true">
            <div style={{ animationDelay: `${0.5 + n * 0.12}s` }}>
              <Image src={`/robots/blue-${n}.webp`} alt="" width={280} height={280} loading="eager" />
            </div>
          </div>
        ))}

        <div className="hero-copy hero-copy-left">
          <p className="hero-headline display">{PROFILE.headline}</p>
        </div>
        <div className="hero-copy hero-copy-right">
          <p className="hero-role">{PROFILE.role}</p>
          <div className="hero-actions">
            <Magnetic>
              <SiteLink href="/#projects" className="button">
                View Projects
                <ArrowDown size={19} aria-hidden="true" />
              </SiteLink>
            </Magnetic>
            {PROFILE.cv && (
              <a href={PROFILE.cv} download="Chinmoy_Datta_CV.pdf" className="button button-line">
                <Download size={19} aria-hidden="true" />
                Download CV
              </a>
            )}
          </div>
          <div className="hero-socials">
            {SOCIALS.map(([label, href, Icon]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="icon-button">
                <Icon size={23} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <About progress={scroll} />
        <div className="hero-exit" aria-hidden="true" />
      </motion.div>
      <PlainAbout />
    </section>
  );
}
