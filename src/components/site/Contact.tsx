'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useTransform } from 'framer-motion';
import { Check, Copy, Send } from 'lucide-react';
import { PROFILE } from '@/data/profile';
import { ease, seg } from '@/lib/motion/math';
import { EASE_OUT, usePrefersReducedMotion, useStageProgress, vars } from '@/lib/motion/hooks';
import { smoothScrollTo } from '@/lib/motion/smoothScroll';
import { RiseText } from '@/components/motion/RiseText';
import { Logo } from './Logo';
import './contact.css';

const TOPICS = ['Full Stack Project', 'Next.js / Frontend', 'Backend & API', 'Consulting / Architecture'];
const EMPTY = { name: '', email: '', message: '' };
/** Seconds from the click until the robot is gone with the letter. The steps are in contact.css. */
const FLIGHT = 3.7;
const CONFETTI = 26;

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
  const progress = useStageProgress(desk, ['start 0.95', 'end 1.15']);
  const style = vars({ '--in': useTransform(progress, (p) => 1 - seg(p, 0.15, 1, ease.inOut)) });

  // The robot follows what is written
  const name = letter.name.trim().split(/\s+/)[0];
  const step = letter.message.trim() ? 3 : /.@.+\../.test(letter.email) ? 2 : name ? 1 : 0;
  const says = ['Hi! What can I build for you?', `Nice to meet you, ${name}!`, 'Now tell me about your idea', 'Looks good. Shall I take it?'][step];

  const text = `${letter.message}\n\n${letter.name}\n${letter.email}`;
  const mail = `mailto:${PROFILE.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(text)}`;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== 'writing') return;
    setState('flying');
    // The place keeps its size, and the envelope is in the middle of the screen
    const box = desk.current?.getBoundingClientRect();
    if (box) {
      setHeight(box.height);
      if (!reduced) smoothScrollTo(box.top + scrollY + (box.height - innerHeight) / 2);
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
        <div className="contact-side">
          <div id="contact-title">
            <RiseText text="Let's build something" className="display section-title" />
          </div>
          <div className="contact-robot" data-away={state !== 'writing' || undefined} aria-hidden="true">
            {/* A new key makes it hop with every step */}
            <div key={step}>
              <Image src="/robots/blue-1.webp" alt="" width={300} height={300} />
            </div>
            <p key={`says-${step}`}>{says}</p>
          </div>
          <div className="contact-mail">
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
            <button type="button" className="icon-button" onClick={copy} aria-label="Copy email address">
              {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
            </button>
            <span role="status">{copied ? 'Copied' : ''}</span>
          </div>
        </div>

        <motion.div ref={desk} className="contact-desk" data-state={state} style={{ ...style, minHeight: state === 'writing' ? undefined : height }}>
          <div className="contact-flap" aria-hidden="true" />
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

          {state === 'flying' && !reduced && <Post />}
          <div className="contact-pocket" aria-hidden="true" />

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
      </div>
    </section>
  );
}
