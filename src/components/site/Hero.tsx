'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { Cubes } from './Cubes';
import { Film } from './Film';
import { Room } from './Room';
import { SiteLink } from './SiteLink';
import type { CubesEvent } from './cubes.worker';
import type { FilmEvent } from './film.worker';
import './hero.css';

const NAME = [...'CHINMOY'];
const FLOAT = { stiffness: 60, damping: 18 };

const START = `https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent('Hi Chinmoy, I want a website.')}`;
const SOCIALS = [
  ['GitHub', PROFILE.github, FaGithub],
  ['LinkedIn', PROFILE.linkedin, FaLinkedin],
  ['WhatsApp', `https://wa.me/${PROFILE.whatsapp}`, FaWhatsapp],
] as const;

/** Milliseconds a clear photograph stays. Only the first one goes sooner, so nobody misses it. */
const STAY = [2600, 20000];
/** Milliseconds each of PROFILE.fields stays in the headline. */
const WORD = 2600;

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
 * He is made of cubes, which fly apart and find back together. The scroll throws them at the reader,
 * one of them opens, and a film flies on from there. At its end a second cube opens onto the rest of the page.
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
  /** How often the portrait has fallen apart, and whether it is complete again. */
  const [turn, setTurn] = useState(0);
  const [whole, setWhole] = useState(true);
  /** Null until it is known whether there are cubes. Without them the photographs just take turns. */
  const [cubes, setCubes] = useState<boolean | null>(null);
  /** At the top of the page, where it happens by itself. */
  const [resting, setResting] = useState(true);
  const onCubes = useCallback((event: CubesEvent) => {
    setCubes(event === 'whole');
    setWhole(true);
  }, []);
  const fallApart = useCallback(() => {
    if (!whole || cubes === null) return;
    setTurn((n) => n + 1);
    setWhole(!cubes);
  }, [whole, cubes]);
  useEffect(() => {
    if (reduced || !resting || !whole || cubes === null) return;
    const timer = setTimeout(fallApart, STAY[turn ? 1 : 0]);
    return () => clearTimeout(timer);
  }, [reduced, resting, whole, cubes, turn, fallApart]);
  // Shapes that cost a lot to paint are only there while they can be seen
  const [part, setPart] = useState<ReturnType<typeof partAt>>('opening');
  useMotionValueEvent(scroll, 'change', (p) => {
    setPart(partAt(p));
    setResting(p < 0.004);
    if (thing && Math.abs(window.scrollY - openedAt.current) > LEAVE) closeThing();
  });
  const [word, setWord] = useState(0);
  useEffect(() => {
    if (reduced || !resting) return;
    const timer = setInterval(() => setWord((n) => n + 1), WORD);
    return () => clearInterval(timer);
  }, [reduced, resting]);
  const mouseX = useSpring(0, FLOAT);
  const mouseY = useSpring(0, FLOAT);

  const burst = useTransform(progress, (p) => seg(p, 0.02, 0.6, ease.in));

  const stage = vars({
    '--copy': useTransform(progress, (p) => seg(p, 0.02, 0.24)),
    '--part': useTransform(progress, (p) => seg(p, 0.04, 0.55, ease.in)),
    '--fly': useTransform(progress, (p) => seg(p, 0.06, 0.5, ease.in)),
    '--grow': useTransform(progress, (p) => seg(p, 0.2, 0.96, ease.in3)),
    '--shut': useTransform(progress, (p) => 1 - seg(p, 0.4, 0.6)),
    '--still': useTransform(progress, (p) => 1 - seg(p, 0.4, 0.9)),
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

        <Cubes turn={turn} whole={whole} burst={burst} visible={part === 'opening'} area={section} onEvent={onCubes} />
        {cubes && <button type="button" className="hero-touch" aria-label="Take the portrait apart" onClick={fallApart} />}

        <div className="hero-rim" aria-hidden="true" />
        <div className="hero-fill">
          <Film moment={moment} clip={state === 'leaving' ? null : thing} warm={warm} onEvent={onFilm} />
          <div className="hero-lid" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>

        {[3, 4].map((n) => (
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
              {PROFILE.fields.map((field, i, { length }) => (
                <span key={field} data-now={i === word % length || undefined} data-was={(word > 0 && i === (word - 1) % length) || undefined}>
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
                <span>
                  <span className="hero-cv-word">Download </span>CV
                </span>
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
