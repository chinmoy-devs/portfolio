'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowUpRight, BookOpen, Lock } from 'lucide-react';
import { PROFILE } from '@/data/profile';
import { PATHCHORCHA, PORTAL_SITES, PORTAL_STACK, host } from '@/data/work';
import { clamp, ease, lerp, seg } from '@/lib/motion/math';
import { useMediaQuery, useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './work.css';

/** The big one: its picture fills the screen, moves away into a browser window, and the phone comes out in front of it. */
function Pathchorcha() {
  const section = useRef<HTMLElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  /** From the window's own place to the whole screen: right, down, and how much larger. */
  const [full, setFull] = useState([0, 0, 1]);
  const progress = useStageProgress(section);
  const enter = useStageProgress(section, ['start end', 'start start']);

  useEffect(() => {
    const el = shot.current;
    const stage = el?.closest<HTMLElement>('.work-stage');
    if (!el || !stage) return;
    const measure = () => {
      let [x, y] = [0, 0];
      for (let at: HTMLElement | null = el; at && at !== stage; at = at.offsetParent as HTMLElement | null) {
        x += at.offsetLeft;
        y += at.offsetTop;
      }
      const { offsetWidth: w, offsetHeight: h } = el;
      const { clientWidth: W, clientHeight: H } = stage;
      if (w) setFull([W / 2 - x - w / 2, H / 2 - y - h / 2, (W > H ? Math.max(W / w, H / h) : W / w) * 1.02]);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(stage);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const style = vars({
    '--far': useTransform(progress, (p) => 1 - seg(p, 0.1, 0.62, ease.inOut)),
    '--lean': useTransform(progress, (p) => Math.sin(seg(p, 0.1, 0.72, ease.linear) * Math.PI)),
    '--phone': useTransform(progress, (p) => 1 - seg(p, 0.5, 0.82, ease.out)),
    '--text': useTransform(progress, (p) => seg(p, 0.48, 0.78, ease.out)),
    '--rise': useTransform(enter, (p) => 1 - seg(p, 0, 1, ease.out)),
    '--x': `${full[0]}px`,
    '--y': `${full[1]}px`,
    '--s': full[2] - 1,
  });
  return (
    <article ref={section} className="work-main">
      <motion.div className="work-stage" style={style}>
        <div className="work-devices" aria-hidden="true">
          <div ref={shot} className="work-window">
            <p>{host(PATHCHORCHA.url)}</p>
            <Image src="/work/pathchorcha.webp" alt="" width={1600} height={1000} sizes="100vw" />
          </div>
          <Image className="work-phone" src="/work/pathchorcha-phone.webp" alt="" width={585} height={1266} sizes="(min-width: 900px) 14vw, 26vw" />
        </div>
        <div className="work-text">
          <p className="work-period">{PATHCHORCHA.period}</p>
          <h3 className="display">{PATHCHORCHA.name}</h3>
          <p>{PATHCHORCHA.description}</p>
          <ul className="work-tags">
            {PATHCHORCHA.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <a href={PATHCHORCHA.url} target="_blank" rel="noopener noreferrer" className="button">
            Open live site
            <ArrowUpRight size={19} aria-hidden="true" />
          </a>
        </div>
      </motion.div>
    </article>
  );
}

/** Between two websites on the wheel, in degrees. */
const STEP = 54;

/** Rounded, so that the server and the browser write the same digits. */
const digits = (v: number) => +v.toFixed(4);

/** A website on the wheel, and the line that ties it to the portal. At first all of them are seen, small and side by side. */
function PortalSite({ site, index, position, tall }: { site: (typeof PORTAL_SITES)[number]; index: number; position: MotionValue<number>; tall: boolean }) {
  const wheel = useTransform(position, (p) => seg(p, 0.04, 0.9, ease.inOut));
  const angle = useTransform([position, wheel], ([p, w]: number[]) => {
    const beside = index - (PORTAL_SITES.length - 1) / 2;
    return digits(lerp(tall ? beside * 11 : beside * 10.5 + 8, (index + 1 - p) * STEP, w));
  });
  const near = useTransform([angle, wheel], ([a, w]: number[]) => digits(w * Math.max(0, Math.cos((clamp(a, -90, 90) * Math.PI) / 180)) ** 4));
  const reach = useTransform(wheel, (w) => digits(lerp(tall ? 1.6 : index % 2 ? 0.62 : 1, 1, w)));
  const light = useTransform([near, wheel], ([n, w]: number[]) => digits(lerp(1, 0.25 + n * 0.75, w)));
  const style = vars({
    '--near': near,
    '--light': light,
    '--size': useTransform([near, wheel], ([n, w]: number[]) => digits(lerp(0.39, 0.6 + n * 0.4, w))),
    '--cos': useTransform([angle, reach], ([a, r]: number[]) => digits(r * Math.cos((a * Math.PI) / 180))),
    '--sin': useTransform([angle, reach], ([a, r]: number[]) => digits(r * Math.sin((a * Math.PI) / 180))),
  });
  const zIndex = useTransform(near, (n) => 1 + Math.round(n * 9));
  // On a wide screen the wheel turns past its right side, on an upright one past its lowest point
  const spoke = useTransform(angle, (a) => (tall ? 90 - a : a));
  const visibility = useTransform(angle, (a) => (Math.abs(a) < 100 ? 'visible' : 'hidden'));
  return (
    <>
      <motion.li className="work-spoke" aria-hidden="true" style={{ rotate: spoke, visibility, ...vars({ '--light': light, '--reach': reach }) }}>
        <i />
      </motion.li>
      <motion.li className="work-card" style={{ ...style, visibility, zIndex }}>
        <div className="work-window">
          <p>{host(site.url)}</p>
          <div className="work-shot">
            <Image src={`/work/${site.id}.webp`} alt="" width={860} height={537} sizes="(min-width: 900px) 40vw, 84vw" />
          </div>
        </div>
        <div className="work-card-text">
          <h4>
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="card-link">
              {site.name}
              <ArrowUpRight size={20} aria-hidden="true" />
            </a>
          </h4>
          <span>{site.period}</span>
          <p>{site.description}</p>
        </div>
      </motion.li>
    </>
  );
}

/** One private portal in the middle of a wheel. The scroll turns it, and every website gets its course material in turn. */
function Portal() {
  const section = useRef<HTMLDivElement>(null);
  const { position, active } = useStory(section, PORTAL_SITES.length + 1);
  const enter = useStageProgress(section, ['start 0.6', 'start start']);
  const tall = useMediaQuery('(max-aspect-ratio: 1/1)');
  const style = vars({
    '--book': useTransform(enter, (p) => seg(p, 0.25, 1, ease.in)),
    '--intro': useTransform(position, (p) => 1 - seg(p, 0.1, 0.6)),
    '--turn': useTransform(position, (p) => `${-p * STEP}deg`),
  });
  return (
    <div ref={section} className="work-map">
      <motion.div className="work-stage" style={style}>
        <div className="work-ring" aria-hidden="true" />
        <ul className="work-cards">
          {PORTAL_SITES.map((site, i) => (
            <PortalSite key={site.id} site={site} index={i} position={position} tall={tall} />
          ))}
        </ul>
        <div className="work-hub">
          <div className="work-hub-stack" aria-hidden="true">
            <BookOpen className="work-book" size={46} />
            {/* A new key plays the jump again for every website */}
            <div key={active}>
              <span />
              <span />
              <span>
                <Lock size={38} strokeWidth={2.4} />
              </span>
            </div>
          </div>
          <div className="work-hub-text">
            <h3 className="display">One study portal feeds them all</h3>
            <p>I built it as an internal server: course material goes in once, and every website here gets it from there. It is private, so there is no link.</p>
            <ul className="work-tags">
              {PORTAL_STACK.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function Work() {
  return (
    <section id="work" className="work" aria-labelledby="work-title">
      <header className="work-head">
        <div id="work-title">
          <RiseText text={`At work at ${PROFILE.company}`} className="display section-title" />
        </div>
        <p>
          The projects above are my own. These are company websites that real students use, and I build and look after them as a developer at{' '}
          <a href={PROFILE.companyUrl} target="_blank" rel="noopener noreferrer">
            {PROFILE.company}
          </a>
          .
        </p>
      </header>
      <Pathchorcha />
      <Portal />
    </section>
  );
}
