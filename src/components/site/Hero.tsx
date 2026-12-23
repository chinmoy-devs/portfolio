'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { motion, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, Download } from 'lucide-react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { PROFILE } from '@/data/profile';
import { ease, seg } from '@/lib/motion/math';
import { usePrefersReducedMotion, useStageProgress, vars } from '@/lib/motion/hooks';
import { Magnetic } from '@/components/motion/Magnetic';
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

/** The name parts, the robots leave, and the neon triangle grows until the page is inside it. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const progress = useStageProgress(section, ['start start', 'end end'], 0);
  const mouseX = useSpring(0, FLOAT);
  const mouseY = useSpring(0, FLOAT);

  const stage = vars({
    '--copy': useTransform(progress, (p) => seg(p, 0.02, 0.24)),
    '--part': useTransform(progress, (p) => seg(p, 0.04, 0.55, ease.in)),
    '--fly': useTransform(progress, (p) => seg(p, 0.06, 0.5, ease.in)),
    '--sink': useTransform(progress, (p) => seg(p, 0.16, 0.56, ease.in)),
    '--fill': useTransform(progress, (p) => seg(p, 0.03, 0.2)),
    '--grow': useTransform(progress, (p) => 1 + 9 * seg(p, 0.3, 0.92, ease.in3)),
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
      <motion.div className="hero-stage" style={stage}>
        <h1 className="hero-name">
          <span className="sr-only">{PROFILE.name}</span>
          {NAME.map((letter, i) => (
            <span key={i} aria-hidden="true" style={{ '--k': i - 3 } as React.CSSProperties}>
              <b style={{ animationDelay: `${0.1 + Math.abs(i - 3) * 0.07}s` }}>{letter}</b>
            </span>
          ))}
        </h1>

        <div className="hero-fill" aria-hidden="true" />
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
      </motion.div>
    </section>
  );
}
