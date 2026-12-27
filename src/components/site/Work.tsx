'use client';

import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useInView, useTransform } from 'framer-motion';
import { ArrowUpRight, Lock } from 'lucide-react';
import { PROFILE } from '@/data/profile';
import { PATHCHORCHA, PORTAL_SITES, PORTAL_STACK, host } from '@/data/work';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './work.css';

/** The big one: its window stands up as it scrolls in, and the phone comes out in front of it. */
function Pathchorcha() {
  const box = useRef<HTMLDivElement>(null);
  const progress = useStageProgress(box, ['start end', 'center center']);
  const style = vars({
    '--lean': useTransform(progress, (p) => `${38 * (1 - seg(p, 0.1, 0.95, ease.out))}deg`),
    '--phone': useTransform(progress, (p) => 1 - seg(p, 0.45, 1, ease.out)),
  });
  return (
    <article className="work-main">
      <motion.div ref={box} className="work-devices" style={style} aria-hidden="true">
        <div className="work-window">
          <p>{host(PATHCHORCHA.url)}</p>
          <Image src="/work/pathchorcha.webp" alt="" width={1600} height={1000} sizes="(min-width: 900px) 60vw, 92vw" />
        </div>
        <Image className="work-phone" src="/work/pathchorcha-phone.webp" alt="" width={585} height={1266} sizes="(min-width: 900px) 14vw, 26vw" />
      </motion.div>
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
    </article>
  );
}

function PortalSite({ site, index, onArrive }: { site: (typeof PORTAL_SITES)[number]; index: number; onArrive: (index: number) => void }) {
  const card = useRef<HTMLLIElement>(null);
  const on = useInView(card, { once: true, amount: 0.35 });
  useEffect(() => {
    if (on) onArrive(index);
  }, [on, index, onArrive]);
  return (
    <li ref={card} className="work-card" data-on={on || undefined} style={{ '--i': index } as CSSProperties}>
      <div className="work-window">
        <p>{host(site.url)}</p>
        <div className="work-shot">
          <Image src={`/work/${site.id}.webp`} alt="" width={860} height={537} sizes="(min-width: 900px) 34vw, 92vw" />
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
    </li>
  );
}

/** One private portal in the middle, and a line to every website that it sends course material to. */
function Portal() {
  const map = useRef<HTMLDivElement>(null);
  const near = useInView(map);
  const [lines, setLines] = useState<string[]>([]);
  const [arrived, setArrived] = useState<ReadonlySet<number>>(new Set());
  const arrive = useCallback((index: number) => setArrived((before) => new Set(before).add(index)), []);

  useEffect(() => {
    const el = map.current;
    if (!el) return;
    const measure = () => {
      const hub = el.querySelector<HTMLElement>('.work-hub-stack');
      const cards = [...el.querySelectorAll<HTMLElement>('.work-card')];
      if (!hub?.offsetParent) return; // the page is not shown
      const all = el.getBoundingClientRect();
      const at = (one: HTMLElement) => {
        const { left, top, width, height } = one.getBoundingClientRect();
        return { left: left - all.left, top: top - all.top, right: left - all.left + width, bottom: top - all.top + height };
      };
      const text = at(el.querySelector<HTMLElement>('.work-hub')!);
      const from = at(hub);
      const x = (from.left + from.right) / 2;
      const y = (from.top + from.bottom) / 2;
      const wide = window.matchMedia('(min-width: 900px)').matches;
      setLines(
        cards.map((card, i) => {
          const to = at(card);
          // On a phone from card to card. On a wide screen the last one stands right below the portal
          if (!wide || i === cards.length - 1) return `M${x} ${(wide || !i ? text : at(cards[i - 1])).bottom + 14}V${to.top}`;
          // Out of the portal to the side, up or down beside its text, and into the card
          const side = to.left > x ? 1 : -1;
          const end = side > 0 ? to.left : to.right;
          const turn = ((side > 0 ? text.right : text.left) + end) / 2;
          const height = to.top + (to.bottom - to.top) * 0.4;
          const way = Math.sign(height - y);
          const r = Math.min(18, Math.abs(height - y) / 2, Math.abs(end - turn));
          return `M${x} ${y}H${turn - side * r}Q${turn} ${y} ${turn} ${y + way * r}V${height - way * r}Q${turn} ${height} ${turn + side * r} ${height}H${end}`;
        })
      );
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={map} className="work-map" data-near={near || undefined}>
      <svg fill="none" aria-hidden="true">
        {lines.map((d, i) => (
          <path key={i} d={d} pathLength={1} data-on={arrived.has(i) || undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </svg>
      {lines.map((d, i) => (
        <i key={i} className="work-packet" data-on={arrived.has(i) || undefined} style={{ offsetPath: `path("${d}")`, '--i': i } as CSSProperties} />
      ))}
      <div className="work-hub">
        <div className="work-hub-stack" aria-hidden="true">
          <span />
          <span />
          <span>
            <Lock size={38} strokeWidth={2.4} />
          </span>
        </div>
        <h3 className="display">One study portal feeds them all</h3>
        <p>I built it as an internal server: course material goes in once, and every website here gets it from there. It is private, so there is no link.</p>
        <ul className="work-tags">
          {PORTAL_STACK.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>
      <ul className="work-cards">
        {PORTAL_SITES.map((site, i) => (
          <PortalSite key={site.id} site={site} index={i} onArrive={arrive} />
        ))}
      </ul>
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
