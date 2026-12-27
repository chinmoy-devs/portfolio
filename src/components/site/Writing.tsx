'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Post, TOPICS, formatDate } from '@/data/posts';
import { clamp, ease, seg } from '@/lib/motion/math';
import { useMediaQuery, usePrefersReducedMotion, useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { useLatestPosts } from './LatestPosts';
import { Logo } from './Logo';
import './writing.css';

/** A turning page bends, so it is cut into this many strips. The cover is a board and stays flat. */
const STRIPS = 7;
const TONES = 4;

const Photo = ({ post }: { post: Post }) => (
  <Image src={post.cover} alt="" fill sizes="(min-width: 900px) 45vw, 92vw" className="object-cover" />
);

const Cover = () => (
  <div className="book-cover">
    <Logo size={46} />
    <p className="display">Blog</p>
    <span>Chinmoy Datta</span>
  </div>
);

/** `link` is only for the page that can be read. The bending copies are pictures of it. */
const Text = ({ post, link }: { post: Post; link?: boolean }) => (
  <div className="book-text">
    <p className="book-topic">{TOPICS[post.topic]}</p>
    {link ? (
      <h3 className="display">
        <Link href={`/blog/${post.slug}`} className="card-link">
          {post.title}
        </Link>
      </h3>
    ) : (
      <p className="display book-title">{post.title}</p>
    )}
    <p className="book-excerpt">{post.excerpt}</p>
    <p className="book-date">
      {formatDate(post.published)}, {post.minutes} min read
    </p>
  </div>
);

const tone = (index: number) => `book-tone-${index % TONES}`;

/** A flat page. It is there while `from` < position <= `to`. */
function Page({ side, position, from, to, className, children }: { side: 'one' | 'two'; position: MotionValue<number>; from: number; to: number; className: string; children: ReactNode }) {
  const visibility = useTransform(position, (p) => (p > from && p <= to ? 'visible' : 'hidden'));
  return (
    <motion.div className={`book-page book-${side} ${className}`} style={{ visibility }}>
      {children}
    </motion.div>
  );
}

function Strip({ at, count, front, back, frontClass, backClass }: { at: number; count: number; front: ReactNode; back: ReactNode; frontClass: string; backClass: string }) {
  const cut = (index: number) => ({ '--cut': index }) as React.CSSProperties;
  return (
    <div className="book-strip">
      <div className={`book-face ${frontClass}`} style={cut(at)}>
        <div>{front}</div>
        <i />
      </div>
      <div className={`book-face book-back ${backClass}`} style={cut(count - 1 - at)}>
        <div>{back}</div>
        <i />
      </div>
      {at < count - 1 && <Strip at={at + 1} count={count} front={front} back={back} frontClass={frontClass} backClass={backClass} />}
    </div>
  );
}

/** The leaves in the air: the cover, and one for every article but the last. Only one is seen at a time. */
function Leaves({ posts, position, tall }: { posts: Post[]; position: MotionValue<number>; tall: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const leaves = [...box.current!.children].map((leaf) => ({
      leaf: leaf as HTMLElement,
      strips: [...leaf.querySelectorAll<HTMLElement>('.book-strip')],
      shades: [...leaf.querySelectorAll<HTMLElement>('i')],
    }));
    const move = (p: number) => {
      const now = Math.floor(p);
      const t = p - now;
      leaves.forEach(({ leaf, strips, shades }, i) => {
        const turning = i === now && t > 0;
        leaf.style.visibility = turning ? 'visible' : 'hidden';
        if (!turning) return;
        // The free edge is pulled up first, and lands last
        const curl = strips.length > 1 ? (95 * Math.sin(t * Math.PI * 2)) / (strips.length - 1) : 0;
        strips.forEach((strip, n) => {
          const angle = n ? curl : 180 * t;
          strip.style.transform = tall ? `rotateX(${angle}deg)` : `rotateY(${-angle}deg)`;
          const dark = Math.sin((clamp(180 * t + curl * n, 0, 180) * Math.PI) / 180);
          shades[n * 2].style.opacity = `${dark * 0.42}`;
          shades[n * 2 + 1].style.opacity = `${dark * 0.3}`;
        });
      });
    };
    move(position.get());
    return position.on('change', move);
  }, [position, tall, posts]);

  return (
    <div ref={box} className="book-leaves" aria-hidden="true">
      {posts.map((post, i) => {
        const count = i ? STRIPS : 1;
        return (
          <div key={post.slug} style={{ '--count': count } as React.CSSProperties} className={i ? 'book-leaf' : 'book-leaf book-board'}>
            <Strip
              at={0}
              count={count}
              front={i ? <Text post={posts[i - 1]} /> : <Cover />}
              back={<Photo post={post} />}
              frontClass={i ? tone(i - 1) : 'book-blue'}
              backClass={tone(i)}
            />
          </div>
        );
      })}
    </div>
  );
}

/** The articles are a book. It opens, and its pages turn while scrolling. */
export function Writing() {
  const posts = useLatestPosts();
  const section = useRef<HTMLElement>(null);
  const { position, active, goTo } = useStory(section, posts.length + 1);
  const enter = useStageProgress(section, ['start 0.9', 'start start']);
  const tall = useMediaQuery('(max-aspect-ratio: 1/1)');
  const reduced = usePrefersReducedMotion();
  const [near, setNear] = useState(false);

  // The bending pages are made shortly before they are needed
  useEffect(() => {
    if (reduced || !section.current) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        setNear(true);
      },
      { rootMargin: '150% 0px' }
    );
    watch.observe(section.current);
    return () => watch.disconnect();
  }, [reduced]);

  const last = posts.length;
  const style = vars({
    '--open': useTransform(position, (p) => clamp(p)),
    '--lift': useTransform(position, (p) => Math.sin((p % 1) * Math.PI)),
    '--read': useTransform(position, (p) => (last ? p / last : 0)),
    '--enter': useTransform(enter, (p) => 1 - seg(p, 0, 1, ease.out)),
  });
  const opened = useTransform(position, (p) => (p >= 1 ? 'visible' : 'hidden'));
  if (!last) return null;

  return (
    <section ref={section} id="research" className="writing" style={{ height: `${(last + 1) * 95}svh` }} aria-labelledby="writing-title">
      <motion.div className="writing-stage" style={style}>
        <h2 id="writing-title" className="sr-only">
          Blog
        </h2>
        <div className="book">
          <div className="book-reader" aria-hidden="true">
            <Image src="/robots/blue-2.webp" alt="" width={300} height={300} />
          </div>
          <div className="book-body">
            <motion.div className="book-half book-one" style={{ visibility: opened }} />
            <div className="book-half book-two" />
            {posts.map((post, i) => (
              <Page key={post.slug} side="one" position={position} from={i + 1 - 1e-6} to={i + 2 - 1e-6} className={tone(i)}>
                <Photo post={post} />
              </Page>
            ))}
            {posts.map((post, i) => (
              <Page key={post.slug} side="two" position={position} from={i} to={i + 1 === last ? last + 1 : i + 1} className={tone(i)}>
                <Text post={post} link />
              </Page>
            ))}
            <i className="book-shadow" />
            <Page side="two" position={position} from={-1} to={0} className="book-blue book-front">
              <Cover />
            </Page>
            {near && <Leaves posts={posts} position={position} tall={tall} />}
          </div>
        </div>
        <div className="writing-turn">
          <button type="button" className="icon-button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous page">
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" onClick={() => goTo(active + 1)} disabled={active === last} aria-label="Next page">
            <ArrowRight size={22} aria-hidden="true" />
          </button>
          <Link href="/blog" className="button">
            All articles
            <ArrowRight size={19} aria-hidden="true" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
