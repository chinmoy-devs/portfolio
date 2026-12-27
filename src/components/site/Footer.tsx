'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { PROFILE } from '@/data/profile';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress } from '@/lib/motion/hooks';
import { SiteLink } from './SiteLink';
import { Logo } from './Logo';
import './footer.css';

const NAME = [...'CHINMOY'];
const PAGES = [
  ['About', '/#about'],
  ['Process', '/#process'],
  ['Projects', '/#projects'],
  ['Journey', '/#experience'],
  ['Blog', '/blog'],
  ['Contact', '/#contact'],
];
const SOCIALS = [
  ['GitHub', PROFILE.github],
  ['LinkedIn', PROFILE.linkedin],
  ['WhatsApp', `https://wa.me/${PROFILE.whatsapp}`],
];

function Letter({ letter, index, progress }: { letter: string; index: number; progress: MotionValue<number> }) {
  const y = useTransform(progress, (p) => `${(1 - seg(p, index * 0.09, 0.42 + index * 0.09, ease.out)) * 105}%`);
  return (
    <span>
      <motion.b style={{ y }}>{letter}</motion.b>
    </span>
  );
}

/** The name climbs out of the bottom edge, letter by letter, and a robot waves from behind it. */
export function Footer() {
  const word = useRef<HTMLDivElement>(null);
  const progress = useStageProgress(word, ['start end', 'end end']);
  const robot = useTransform(progress, (p) => `${(1 - seg(p, 0.72, 1, ease.out)) * 90}%`);
  return (
    <footer className="footer">
      <div className="footer-top">
        <p className="footer-role display">
          {PROFILE.role}
          <small>{PROFILE.city}, Bangladesh</small>
        </p>
        <nav aria-label="Footer">
          {PAGES.map(([label, href]) => (
            <SiteLink key={href} href={href}>
              {label}
            </SiteLink>
          ))}
        </nav>
        <div className="footer-social">
          {SOCIALS.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ))}
        </div>
      </div>
      <p className="footer-copy">
        <Logo />
        © {new Date().getFullYear()} {PROFILE.name}
      </p>
      <div ref={word} className="footer-name" aria-hidden="true">
        <div className="footer-robot">
          <motion.div style={{ y: robot }}>
            <Image src="/robots/blue-4.webp" alt="" width={300} height={300} />
          </motion.div>
        </div>
        {NAME.map((letter, i) => (
          <Letter key={i} letter={letter} index={i} progress={progress} />
        ))}
      </div>
    </footer>
  );
}
