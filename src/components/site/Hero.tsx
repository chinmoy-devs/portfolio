'use client';

import { useCallback, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useMotionValueEvent, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, Download } from 'lucide-react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { PORTAL_SITES } from '@/data/work';
import { clamp, ease, lerp, seg } from '@/lib/motion/math';
import { usePrefersReducedMotion, useStageProgress, vars } from '@/lib/motion/hooks';
import { scrollToStage } from '@/lib/motion/smoothScroll';
import { Magnetic } from '@/components/motion/Magnetic';
import { About, PlainAbout } from './About';
import { Film } from './Film';
import { Room } from './Room';
import { SiteLink } from './SiteLink';
import type { FilmEvent } from './film.worker';
import './hero.css';

const NAME = [...'CHINMOY'];
/** Starts halfway along the base: the ends of a drawn line do not join, and there that cannot be seen. */
const TRIANGLE = 'M768 968H191L768 68 1345 968Z';
const FLOAT = { stiffness: 60, damping: 18 };

const START = `https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent('Hi Chinmoy, I want a website.')}`;
const SOCIALS = [
  ['GitHub', PROFILE.github, FaGithub],
  ['LinkedIn', PROFILE.linkedin, FaLinkedin],
  ['WhatsApp', `https://wa.me/${PROFILE.whatsapp}`, FaWhatsapp],
] as const;

/** Share of the scroll that opens the portal. The rest is the film. */
const OPENING = 0.157;
/** Meanwhile the film stands still and the things in the room can be clicked. */
const ROOM = [0.17, 0.325];
const EXIT = 0.895;
/** [scroll, moment of the film]. It stands still for the room, and almost while the portrait is complete. */
const CUES = [[0.015, 0], [ROOM[0], 0.15], [ROOM[1], 0.15], [0.593, 0.52], [0.758, 0.79], [0.837, 0.845], [0.975, 1]];
const partAt = (p: number) =>
  p < OPENING ? 'opening' : p > ROOM[0] - 0.004 && p < ROOM[1] + 0.004 ? 'room' : p < EXIT ? 'film' : 'exit';
/** Scrolling on by this many pixels puts the thing back that is open. */
const LEAVE = 60;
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
  const [thing, setThing] = useState<string | null>(null);
  const [warm, setWarm] = useState<string | null>(null);
  const [state, setState] = useState<'waiting' | 'flying' | 'there' | 'leaving' | null>(null);
  const [playing, setPlaying] = useState(false);
  const openedAt = useRef(0);
  const openThing = (name: string) => {
    openedAt.current = window.scrollY;
    setThing(name);
    setState('waiting');
  };
  const closeThing = useCallback(() => setState('leaving'), []);
  const goOn = () => {
    closeThing();
    scrollToStage(section.current, 0.36);
  };
  const onFilm = useCallback((event: FilmEvent) => {
    if (event === 'ready' || event === 'loading') setPlaying(event === 'ready');
    else if (event === 'closed') {
      setThing(null);
      setState(null);
    } else setState((now) => (now === 'leaving' || !now ? now : event === 'started' ? 'flying' : 'there'));
  }, []);
  // Shapes that cost a lot to paint are only there while they can be seen
  const [part, setPart] = useState<ReturnType<typeof partAt>>('opening');
  useMotionValueEvent(scroll, 'change', (p) => {
    setPart(partAt(p));
    if (thing && Math.abs(window.scrollY - openedAt.current) > LEAVE) closeThing();
  });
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
    '--exit': useTransform(scroll, (p) => seg(p, EXIT, 1, ease.in3)),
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
          <Film moment={moment} clip={state === 'leaving' ? null : thing} warm={warm} onEvent={onFilm} />
        </div>
        <div className="hero-frame">
          <svg viewBox="0 0 1536 1024" fill="none" aria-hidden="true" className="hero-triangle">
            {[56, 48, 41].map((wide) => (
              <path key={wide} d={TRIANGLE} pathLength="1" className="hero-glow" strokeWidth={wide} />
            ))}
            <path d={TRIANGLE} pathLength="1" className="hero-neon" />
            <path d={TRIANGLE} pathLength="1" className="hero-core" />
          </svg>
          <div className="hero-me">
            <Image
              src="/hero-image/chinmoy-hoodie.webp"
              alt="Portrait of Chinmoy Datta"
              width={1100}
              height={1065}
              preload
              sizes="(max-width: 767px) 50vw, 43vw"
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
          <p className="hero-headline display">
            {PROFILE.headline}{' '}
            <span className="sr-only">
              {PROFILE.fields.slice(0, -1).join(', ')} and {PROFILE.fields.at(-1)}
            </span>
            <span className="hero-fields" aria-hidden="true">
              {PROFILE.fields.map((field, i) => (
                <span key={field} style={{ '--i': i } as React.CSSProperties}>
                  {field}
                </span>
              ))}
            </span>
          </p>
          <p className="hero-promise">{PROFILE.promise}</p>
        </div>
        <div className="hero-copy hero-copy-right">
          <div className="hero-role">
            <p>{PROFILE.role}</p>
            <p>
              {PROJECTS.length + PORTAL_SITES.length + 1} websites live, made with {PROFILE.stack}
            </p>
          </div>
          <div className="hero-actions">
            <Magnetic>
              <SiteLink href="/#projects" className="button">
                See my work
                <ArrowDown size={19} aria-hidden="true" />
              </SiteLink>
            </Magnetic>
            <Magnetic>
              <a href={START} target="_blank" rel="noopener noreferrer" className="button button-line">
                Start a project
              </a>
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
        <Room active={playing && part === 'room'} open={thing} state={state} onOpen={openThing} onWarm={setWarm} onClose={closeThing} onTour={goOn} />
      </motion.div>
      <PlainAbout />
    </section>
  );
}
