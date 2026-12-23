'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Send } from 'lucide-react';
import { PROFILE } from '@/data/profile';
import { EASE_OUT, usePrefersReducedMotion } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './contact.css';

const TOPICS = ['Full Stack Project', 'Next.js / Frontend', 'Backend & API', 'Consulting / Architecture'];
const EMPTY = { name: '', email: '', message: '' };
const FLIGHT = 1.9;

function Plane() {
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <path d="M4 46 116 4 78 92 52 62z" fill="#fff" />
      <path d="M116 4 52 62l-4 30z" fill="#cfc4f5" />
      <path d="M4 46 116 4 52 62z" fill="#f3efff" />
      <path d="m48 92 13-20-9-10z" fill="#a898dd" />
    </svg>
  );
}

/** The letter folds into a paper plane and flies off, then the visitor's own mail app opens with the text. */
export function Contact() {
  const [letter, setLetter] = useState(EMPTY);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [state, setState] = useState<'writing' | 'flying' | 'gone'>('writing');
  const [copied, setCopied] = useState(false);
  const status = useRef<HTMLHeadingElement>(null);
  const reduced = usePrefersReducedMotion();

  const text = `${letter.message}\n\n${letter.name}\n${letter.email}`;
  const mail = `mailto:${PROFILE.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(text)}`;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== 'writing') return;
    setState('flying');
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
          <div className="contact-mail">
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
            <button type="button" className="icon-button" onClick={copy} aria-label="Copy email address">
              {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
            </button>
            <span role="status">{copied ? 'Copied' : ''}</span>
          </div>
        </div>

        <div className="contact-desk">
          <AnimatePresence initial={false}>
            {state === 'writing' && (
              <motion.form
                key="letter"
                onSubmit={send}
                className="contact-letter"
                initial={{ opacity: 0, y: 80, rotate: 4 }}
                animate={{ opacity: 1, y: 0, rotate: 0, transition: { duration: 0.8, ease: EASE_OUT } }}
                exit={{ scaleX: 0.16, scaleY: 0.1, rotate: -18, skewX: -24, opacity: [1, 1, 0], transition: { duration: 0.6, ease: [0.6, 0, 0.3, 1] } }}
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

          {state === 'flying' && !reduced && (
            <motion.div
              className="contact-plane"
              initial={{ x: 0, y: 0, scale: 0, rotate: 10 }}
              animate={{
                x: ['0vw', '-6vw', '-22vw', '10vw', '70vw'],
                y: ['0svh', '6svh', '-8svh', '-34svh', '-80svh'],
                scale: [0, 1, 1.1, 0.95, 0.5],
                rotate: [10, 24, 6, -10, -22],
              }}
              transition={{ duration: FLIGHT - 0.35, delay: 0.35, times: [0, 0.18, 0.42, 0.7, 1], ease: 'easeInOut' }}
            >
              <Plane />
            </motion.div>
          )}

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
                <button type="button" className="button button-line" onClick={() => setState('writing')}>
                  Back to the letter
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
