'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Check, Copy, Mail, Send } from 'lucide-react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { PROFILE } from '@/data/profile';
import { ease, lerp, seg } from '@/lib/motion/math';
import { EASE_OUT, usePrefersReducedMotion, useStageProgress, vars } from '@/lib/motion/hooks';
import { smoothScrollTo } from '@/lib/motion/smoothScroll';
import { RiseText } from '@/components/motion/RiseText';
import { Logo } from './Logo';
import './contact.css';

const TOPICS = ['Full Stack Project', 'Next.js / Frontend', 'Backend & API', 'Consulting / Architecture'];
const LINKS = [
  ['WhatsApp', `https://wa.me/${PROFILE.whatsapp}`, FaWhatsapp],
  ['LinkedIn', PROFILE.linkedin, FaLinkedin],
  ['GitHub', PROFILE.github, FaGithub],
] as const;
const EMPTY = { name: '', email: '', message: '' };
/** Seconds from the click until the robot is gone with the letter. The steps are in contact.css. */
const FLIGHT = 3.7;
const CONFETTI = 26;
/** The letter stands still this far below the top of the screen. The same as in contact.css. */
const TOP = 84;

/** The letter goes into an envelope, the envelope is sealed, and a robot flies away with it. */
function Post() {
  return (
    <div className="post" aria-hidden="true">
      <div className="post-trail" />
      <div className="post-envelope">
        <div className="post-back" />
        <div className="post-letter">
          <i />
          <i />
          <i />
        </div>
        <div className="post-pocket" />
        <div className="post-flap" />
        <div className="post-seal">
          <Logo size={34} />
        </div>
      </div>
      <Image className="post-robot" src="/robots/blue-1.webp" alt="" width={300} height={300} />
      {Array.from({ length: CONFETTI }, (_, i) => (
        <b
          key={i}
          className="post-confetti"
          style={
            {
              '--x': `${(Math.cos(i * 2.4) * (120 + ((i * 53) % 190))).toFixed(0)}px`,
              '--y': `${(Math.sin(i * 2.4) * (90 + ((i * 37) % 150)) - 60).toFixed(0)}px`,
              '--turn': `${((i * 97) % 720) - 360}deg`,
              '--tone': ['#028bef', '#fff', '#38dcff', '#ffd23f'][i % 4],
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** The letter comes out of its envelope. Sent, it goes back in and flies off, then the visitor's own mail app opens with the text. */
export function Contact() {
  const [letter, setLetter] = useState(EMPTY);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [state, setState] = useState<'writing' | 'flying' | 'gone'>('writing');
  const [copied, setCopied] = useState(false);
  const status = useRef<HTMLHeadingElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  const reduced = usePrefersReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  /** The letter, the room on the screen, the top of the headline, and the text beside the letter, if it is beside it. */
  const [size, setSize] = useState({ w: 0, h: 0, view: 0, cap: 0, beside: 0 });
  const progress = useStageProgress(track, [`start ${TOP}px`, `end ${TOP}px`]);
  useMotionValueEvent(progress, 'change', (p) => setOpened(p > 0.9));

  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const measure = () => {
      if (el.offsetHeight < 200) return;
      const title = document.querySelector('#contact-title .display');
      // From the top of the line to the top of its capitals
      const cap = title ? parseFloat(getComputedStyle(title).fontSize) * 0.13 : 0;
      const text = side.current;
      const beside = text && text.offsetWidth < innerWidth * 0.6 ? text.offsetHeight : 0;
      setSize({ w: el.offsetWidth, h: el.offsetHeight, view: innerHeight - TOP, cap, beside });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    if (side.current) watch.observe(side.current);
    return () => watch.disconnect();
  }, []);

  // The flap opens, the letter comes up out of the envelope, and grows while the envelope drops away
  const { w, h, view, cap, beside } = size;
  const wide = beside ? w : Math.min(620, w * 0.96);
  // Beside the text, it begins and ends with it
  const high = beside ? Math.min(Math.max(beside - cap, wide / 1.8), wide) : wide / 1.5;
  const small = w ? (0.86 * wide) / w : 1;
  // Closed, it is level with the top of the headline. Then it makes room for its flap
  const start = Math.max((view - high) / 2, high * 0.62 + 4);
  const down = useTransform(progress, (p) => seg(p, 0.1, 0.34, ease.inOut));
  const rise = useTransform(progress, (p) => seg(p, 0.36, 0.66, ease.inOut));
  const grow = useTransform(progress, (p) => seg(p, 0.64, 0.93, ease.inOut));
  const letterAt = useTransform([rise, grow, down], ([up, full, low]: number[]) => {
    if (!w || full === 1) return 'none';
    const tall = lerp(lerp(high * 0.8, h * small, seg(up, 0.15, 1)), h, full);
    const y = lerp(lerp(lerp(cap, start, low) + high * 0.1, 6, up), 0, full);
    return `translateY(${y.toFixed(1)}px) scale(${lerp(small, 1, full).toFixed(4)}, ${(tall / h).toFixed(4)})`;
  });
  const style = vars({
    '--wide': `${wide}px`,
    '--high': `${high}px`,
    '--at': useTransform([rise, grow, down], ([up, full, low]: number[]) => `${lerp(lerp(lerp(cap, start, low), h * small + 14, up), Math.max(view, h) + high * 0.62 + 20, full).toFixed(1)}px`),
    '--flap': useTransform(progress, (p) => `${(seg(p, 0.2, 0.38, ease.inOut) * 180).toFixed(1)}deg`),
    '--flap-z': useTransform(progress, (p): number => (p < 0.29 ? 3 : 0)),
    '--seal': useTransform(progress, (p) => 1 - seg(p, 0.1, 0.2, ease.in)),
    '--mail': useTransform(grow, (full): number => (full < 1 && w ? 1 : 0)),
  });
  const openLetter = () => {
    const box = track.current?.getBoundingClientRect();
    if (box) smoothScrollTo(scrollY + box.top - TOP + box.height * 0.97);
  };

  // The robot follows what is written
  const name = letter.name.trim().split(/\s+/)[0];
  const step = letter.message.trim() ? 3 : /.@.+\../.test(letter.email) ? 2 : name ? 1 : 0;
  const hello = opened || reduced ? 'Hi! What can I build for you?' : 'A letter! Scroll, and it opens';
  const says = [hello, `Nice to meet you, ${name}!`, 'Now tell me about your idea', 'Looks good. Shall I take it?'][step];

  const text = `${letter.message}\n\n${letter.name}\n${letter.email}`;
  const mail = `mailto:${PROFILE.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(text)}`;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== 'writing') return;
    setState('flying');
    // The place keeps its size, and the envelope is on the screen
    const box = desk.current?.getBoundingClientRect();
    if (box) {
      setHeight(box.height);
      if (!reduced && box.top < TOP - 1) smoothScrollTo(scrollY + Math.max(box.top - TOP, box.top + (box.height - innerHeight) / 2));
    }
    window.setTimeout(
      () => {
        setState('gone');
        Object.assign(document.createElement('a'), { href: mail }).click();
        requestAnimationFrame(() => status.current?.focus({ preventScroll: true }));
      },
      reduced ? 0 : FLIGHT * 1000
    );
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked: the address is on the page and can be selected
    }
  };

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="contact-inner">
        <div ref={side} className="contact-side">
          <div id="contact-title">
            <RiseText text="Let's build something" className="display section-title" />
          </div>
          <div className="contact-robot" data-away={state !== 'writing' || undefined} aria-hidden="true">
            {/* A new key makes it hop with every step */}
            <div key={step}>
              <Image src="/robots/blue-1.webp" alt="" width={300} height={300} />
            </div>
            <p key={`says-${step}-${opened}`}>{says}</p>
          </div>
          <div className="contact-card">
            <div className="contact-mail">
              <Mail size={26} aria-hidden="true" />
              <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              <button type="button" onClick={copy} aria-label="Copy email address">
                {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
              </button>
              <span role="status" className="sr-only">
                {copied ? 'Copied' : ''}
              </span>
            </div>
            <div className="contact-links">
              {LINKS.map(([label, href, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer">
                  <Icon size={20} aria-hidden="true" />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="contact-pin">
          <div ref={track} className="contact-track" aria-hidden="true" />
          <motion.div ref={desk} className="contact-desk" data-state={state} style={{ ...style, minHeight: state === 'writing' ? undefined : height }}>
            <div className="mail mail-back" aria-hidden="true" />
            <motion.div
              ref={sheet}
              className="contact-sheet"
              style={{ transform: letterAt, pointerEvents: opened || reduced ? 'auto' : 'none' }}
              onFocusCapture={() => !opened && !reduced && openLetter()}
            >
              <AnimatePresence initial={false}>
                {state === 'writing' && (
                  <motion.form
                    key="letter"
                    onSubmit={send}
                    className="contact-letter"
                    initial={{ opacity: 0, y: 80, rotate: 4 }}
                    animate={{ opacity: 1, y: 0, rotate: 0, transition: { duration: 0.8, ease: EASE_OUT } }}
                    exit={{ scaleX: 0.55, scaleY: 0.12, rotateX: 50, y: -150, opacity: [1, 1, 0], transition: { duration: 0.6, ease: [0.6, 0, 0.3, 1] } }}
                  >
                    <fieldset>
                      <legend>What is it about?</legend>
                      <div className="contact-topics">
                        {TOPICS.map((t) => (
                          <label key={t}>
                            <input type="radio" name="topic" checked={t === topic} onChange={() => setTopic(t)} />
                            <span>{t}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="contact-row">
                      <label>
                        Your name
                        <input required maxLength={80} autoComplete="name" value={letter.name} onChange={(e) => setLetter({ ...letter, name: e.target.value })} />
                      </label>
                      <label>
                        Your email
                        <input required type="email" maxLength={254} autoComplete="email" value={letter.email} onChange={(e) => setLetter({ ...letter, email: e.target.value })} />
                      </label>
                    </div>
                    <label>
                      Message
                      <textarea required rows={4} maxLength={1500} value={letter.message} onChange={(e) => setLetter({ ...letter, message: e.target.value })} />
                    </label>
                    <button type="submit" className="button">
                      Send message
                      <Send size={19} aria-hidden="true" />
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>

            {state === 'flying' && !reduced && <Post />}
            <div className="mail mail-pocket" aria-hidden="true" />
            <div className="mail mail-flap" aria-hidden="true" />
            <button type="button" className="mail mail-open" aria-label="Open the letter" tabIndex={opened || reduced ? -1 : 0} onClick={openLetter}>
              <span>
                <Logo size={36} />
              </span>
            </button>

            {state === 'gone' && (
              <motion.div className="contact-gone" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE_OUT }}>
                <h3 ref={status} tabIndex={-1} className="display">
                  Your email app has the letter
                </h3>
                <p>Press send there and it is on its way. No email app opened? Send the same text on WhatsApp.</p>
                <div>
                  <a className="button" href={`https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent(`${topic}\n\n${text}`)}`} target="_blank" rel="noopener noreferrer">
                    Send on WhatsApp
                  </a>
                  <a className="button" href={mail}>
                    Open email again
                  </a>
                  <button type="button" className="button button-line" onClick={() => setState('writing')}>
                    Back to the letter
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
          <div className="contact-room" />
        </div>
      </div>
    </section>
  );
}
