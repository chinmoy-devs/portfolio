'use client';

import { CSSProperties, useRef, useState } from 'react';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowUpRight, Check } from 'lucide-react';
import { OWN_PRODUCTS, SAMPLE, STEPS } from '@/data/process';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './build.css';

const BLINK = PROJECTS.find((project) => project.id === 'blink')?.demoUrl;
const TESTS = ['Phone', 'Computer', 'Slow internet', 'Every button'];

/** Where the cursor is, in hundredths of the window's width. Below zero it draws the plan. */
const PATH: [at: number, x: number, y: number][] = [
  [-1, 5, 9],
  [-0.84, 26, 11],
  [-0.68, 82, 11],
  [-0.5, 48, 30],
  [-0.34, 24, 49],
  [-0.18, 82, 44],
  [0, 79, 63],
  [0.1, 0, 46],
  [0.5, 50, 28],
  [0.9, 100, 42],
  [1, 78, 34],
  [2, 74, 52],
  [2.6, 60, 60],
  [2.85, 77, 55],
  [3, 79, 56],
  [3.45, 30, 60],
  [3.7, 17, 49],
  [4, 32, 38],
  [5, 40, 5],
];

const PLAN = ['Your name', 'Menu', 'One clear sentence', 'Order button', 'Big picture', 'What you sell', '', ''];

/** The website in the window: the tea shop from Blink, or the visitor's own business. */
function Shop({ own }: { own: string }) {
  const headline = own ? `Welcome to ${own}` : SAMPLE.headline;
  const longest = Math.max(...headline.split(/\s+/).map((word) => word.length));
  return (
    <div className="shop">
      <p className="shop-name">{own || SAMPLE.name}</p>
      <p className="shop-menu">
        <span>Shop</span>
        <span>About</span>
        <span>Contact</span>
      </p>
      <p className="shop-title display" style={{ '--fit': Math.min(7.4, 66 / longest) } as CSSProperties}>
        {headline}
      </p>
      <p className="shop-order">Order now</p>
      <div className="shop-picture">{own ? <span className="shop-letter">{[...own][0].toUpperCase()}</span> : <span className="shop-glass" />}</div>
      {(own ? OWN_PRODUCTS : SAMPLE.products).map((product) => (
        <p key={product} className="shop-product">
          <i />
          {product}
        </p>
      ))}
    </div>
  );
}

function Code({ own }: { own: string }) {
  return (
    <pre className="build-code">
      <b>export default function</b> <u>Shop</u>() {'{\n'}
      {'  '}
      <b>return</b> (
      {'\n    <'}
      <u>Page</u> name=<i>&quot;{own || SAMPLE.name}&quot;</i>
      {'>\n      <'}
      <u>Menu</u> links={'{pages}'}
      {' />\n      <'}
      <u>Headline</u>
      {' />\n      <'}
      <u>OrderButton</u> onClick={'{order}'}
      {' />\n      <'}
      <u>Picture</u> priority
      {' />\n      {products.'}
      <u>map</u>
      {'((product) => (\n        <'}
      <u>Product</u> key={'{product.id}'} {'{...product}'}
      {' />\n      ))}\n    </'}
      <u>Page</u>
      {'>\n  );\n}'}
    </pre>
  );
}

function Pointer({ name, className }: { name: string; className: string }) {
  return (
    <span className={`build-pointer ${className}`}>
      <svg viewBox="0 0 20 22">
        <path d="M2 2 18 10.5 10.6 12.6 7 20Z" fill="currentColor" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      <b>{name}</b>
    </span>
  );
}

/** An empty window becomes a website while the page is scrolled, under the name that the visitor gives it. */
export function Build() {
  const section = useRef<HTMLElement>(null);
  const [name, setName] = useState('');
  const own = name.trim();
  const { position, active, goTo } = useStory(section, STEPS.length);
  // The plan is still being drawn when the stage has stopped, so that nobody misses it
  const drawing = useStageProgress(section, ['start 0.5', 'start -0.35']);

  const at = useTransform([position, drawing] as MotionValue<number>[], ([p, d]: number[]) => p + d - 1);
  const stops = PATH.map(([stop]) => stop);
  const scene = vars({
    '--draw': drawing,
    '--design': useTransform(position, (p) => seg(p, 0.1, 0.9, ease.linear)),
    '--apart': useTransform(position, (p) => ease.soft(Math.max(0, 1 - Math.abs(p - 2)))),
    '--pay': useTransform(position, (p) => seg(p, 2.4, 2.85) - seg(p, 3.05, 3.4)),
    '--broken': useTransform(position, (p) => seg(p, 3.05, 3.35) - seg(p, 3.72, 3.9)),
    '--test': useTransform(position, (p) => seg(p, 3.2, 3.9)),
    '--live': useTransform(position, (p) => seg(p, 4.2, 5)),
    '--x': useTransform(at, stops, PATH.map(([, x]) => x)),
    '--y': useTransform(at, stops, PATH.map(([, , y]) => y)),
  });

  const address = `${own.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '') || 'saatrong'}.com`;
  const message = own ? `Hi Chinmoy, I want a website for ${own}.` : 'Hi Chinmoy, I want a website.';

  return (
    <section ref={section} id="process" className="build" aria-labelledby="build-title">
      <motion.div className="build-stage" style={scene} data-step={active}>
        <div className="build-grid" />
        <div className="build-flood" />

        <div id="build-title" className="build-title">
          <RiseText text="How I build your website" className="display" />
        </div>

        <ol className="build-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} data-on={i === active || undefined}>
              <button type="button" className="display" aria-expanded={i === active} onClick={() => goTo(i)}>
                {step.title}
              </button>
              <div className="build-details" inert={i !== active}>
                <div>
                  <p>{step.work}</p>
                  <p className="build-result">
                    <b>You get</b> {step.result}
                  </p>
                  {i === 0 && (
                    <label className="build-name">
                      What is your business called?
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={22}
                        placeholder={SAMPLE.name}
                        autoComplete="organization"
                        enterKeyHint="done"
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                          e.currentTarget.blur();
                          goTo(1);
                        }}
                      />
                    </label>
                  )}
                  {i === STEPS.length - 1 && (
                    <div className="build-links">
                      <a href={`https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="button">
                        Start your project
                      </a>
                      <a href={BLINK} target="_blank" rel="noopener noreferrer" className="button button-line">
                        See the full story
                        <ArrowUpRight size={19} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="build-scene" aria-hidden="true">
          <div className="build-window">
            <div className="build-sheet build-paper">
              <p className="build-bar">
                <i />
                <i />
                <i />
                <span>{STEPS[active].address ?? address}</span>
              </p>
              {PLAN.map((label, i) => (
                <span key={i} className="build-box" style={{ '--i': i } as CSSProperties}>
                  {i === 0 && own ? own : label}
                </span>
              ))}
            </div>
            <div className="build-sheet build-source">
              <Code own={own} />
            </div>
            <div className="build-sheet build-design">
              <Shop own={own} />
            </div>
          </div>

          <div className="build-pay">
            <p>Your order</p>
            <p className="build-row">
              {(own ? OWN_PRODUCTS : SAMPLE.products)[0]} <b>৳ 90</b>
            </p>
            <p className="build-paid">
              <Check strokeWidth={3.5} /> Paid
            </p>
          </div>
          <span className="build-card" />

          <div className="build-phone">
            <Shop own={own} />
          </div>
          <ul className="build-tests">
            {TESTS.map((test, i) => (
              <li key={test} style={{ '--i': i } as CSSProperties}>
                <Check strokeWidth={3.5} /> {test}
              </li>
            ))}
          </ul>

          {[0, 1, 2].map((i) => (
            <p key={i} className="build-news" style={{ '--i': i } as CSSProperties}>
              New order
            </p>
          ))}
          {[0, 1, 2].map((i) => (
            <Pointer key={i} name="Customer" className={`build-customer build-customer-${i}`} />
          ))}
          <Pointer name="Chinmoy" className="build-me" />
        </div>
      </motion.div>
    </section>
  );
}
