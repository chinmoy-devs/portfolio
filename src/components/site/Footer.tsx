'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { PROFILE } from '@/data/profile';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress, vars } from '@/lib/motion/hooks';
import { smoothScrollTo } from '@/lib/motion/smoothScroll';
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
const KEYS = NAME.length + PAGES.length + SOCIALS.length + 2;
/** The order in which the keys fall: scattered over the board, the same on every visit. */
const turnOf = (index: number) => ((index * 7) % KEYS) / KEYS;

/** A key that drops into its place on the board. */
function Key({ index, progress, className = '', children }: { index: number; progress: MotionValue<number>; className?: string; children: ReactNode }) {
  const at = 0.22 + turnOf(index) * 0.44;
  const up = useTransform(progress, (p) => 1 - seg(p, at, at + 0.2, ease.in));
  // The letters of the name are typed once all keys are there
  const typed = index < NAME.length ? 0.81 + index * 0.02 : 2;
  const press = useTransform(progress, (p) => Math.sin(seg(p, typed, typed + 0.045, ease.linear) * Math.PI));
  const transform = useTransform(up, (v) => (v ? `translateY(${-v * 75}svh) rotate(${v * (index % 2 ? 38 : -38)}deg)` : 'none'));
  return (
    <motion.span className={`key ${className}`} style={{ transform, ...vars({ '--press': press }) }}>
      {children}
    </motion.span>
  );
}

/** The page ends on a keyboard. Its keys fall into place and type the name, the links are keys too, and the visitor can play on it. */
export function Footer() {
  const footer = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const progress = useStageProgress(footer, ['start 0.7', 'end end']);
  const [wave, setWave] = useState({ id: 0, x: 50, y: 50 });
  const [down, setDown] = useState('');
  const style = vars({ '--lean': useTransform(progress, (p) => 1 - seg(p, 0, 0.5, ease.out)) });

  const light = (key: Element) => {
    const all = board.current?.getBoundingClientRect();
    if (!all) return;
    const box = key.getBoundingClientRect();
    setWave((old) => ({
      id: old.id + 1,
      x: ((box.x + box.width / 2 - all.x) / all.width) * 100,
      y: ((box.y + box.height / 2 - all.y) / all.height) * 100,
    }));
  };

  // The visitor's own keyboard plays along while this one is on the screen
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const letter = e.key.toUpperCase();
      const box = board.current?.getBoundingClientRect();
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !NAME.includes(letter) || !box || box.top > innerHeight * 0.8) return;
      if ((e.target as Element).closest?.('input, textarea, [contenteditable]')) return;
      setDown(letter);
      const key = board.current?.querySelector(`[data-letter="${letter}"]`);
      if (key) light(key);
    };
    const release = () => setDown('');
    addEventListener('keydown', press);
    addEventListener('keyup', release);
    return () => {
      removeEventListener('keydown', press);
      removeEventListener('keyup', release);
    };
  }, []);

  let index = 0;
  return (
    <footer ref={footer} className="footer">
      <motion.div className="footer-stage" style={style}>
        <div className="footer-top">
          <p className="footer-role display">
            {PROFILE.role}
            <small>{PROFILE.city}, Bangladesh</small>
          </p>
          <div className="footer-robot" aria-hidden="true">
            {/* A new key makes it jump again */}
            <div key={wave.id}>
              <Image src="/robots/blue-4.webp" alt="" width={300} height={300} />
            </div>
          </div>
        </div>
        <div
          ref={board}
          className="board"
          onPointerDown={(e) => {
            const key = (e.target as Element).closest('.key');
            if (key) light(key);
          }}
        >
          <div className="board-light" aria-hidden="true">
            {wave.id > 0 && <i key={wave.id} style={{ left: `${wave.x}%`, top: `${wave.y}%` }} />}
          </div>
          <div className="board-row board-name" aria-hidden="true">
            {NAME.map((letter) => (
              <Key key={letter} index={index++} progress={progress}>
                <b data-letter={letter} data-down={down === letter || undefined}>
                  {letter}
                </b>
              </Key>
            ))}
          </div>
          <nav className="board-row board-pages" aria-label="Footer">
            {PAGES.map(([label, href]) => (
              <Key key={href} index={index++} progress={progress}>
                <SiteLink href={href}>{label}</SiteLink>
              </Key>
            ))}
          </nav>
          <div className="board-row board-last">
            {SOCIALS.map(([label, href]) => (
              <Key key={label} index={index++} progress={progress} className="key-blue">
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </Key>
            ))}
            <Key index={index++} progress={progress} className="key-top">
              <button type="button" aria-label="Back to top" onClick={() => smoothScrollTo(0)}>
                <ArrowUp size={24} aria-hidden="true" />
              </button>
            </Key>
            <Key index={index++} progress={progress} className="key-space">
              <span>
                <Logo size={22} />© {new Date().getFullYear()} {PROFILE.name}
              </span>
            </Key>
          </div>
        </div>
      </motion.div>
    </footer>
  );
}
