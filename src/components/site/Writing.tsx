'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { POSTS, POSTS_ARE_DEMO, Post } from '@/data/posts';
import { clamp } from '@/lib/motion/math';
import { useStageProgress } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './writing.css';

const SHOWN = POSTS.slice(0, 4);

function Sheet({ post, index, progress }: { post: Post; index: number; progress: MotionValue<number> }) {
  // How many sheets already lie on top of this one
  const buried = useTransform(progress, (p) => clamp(p * (SHOWN.length - 1) - index, 0, SHOWN.length));
  const scale = useTransform(buried, (v) => 1 - v * 0.05);
  const rotate = useTransform(buried, (v) => clamp(v) * (index % 2 ? 1.6 : -1.6));
  return (
    <li style={{ '--i': index } as React.CSSProperties}>
      <motion.article className="writing-sheet" style={{ scale, rotate }}>
        <div className="writing-photo">
          <Image src={post.imageUrl} alt="" fill sizes="(min-width: 900px) 45vw, 92vw" className="object-cover" />
        </div>
        <div className="writing-text">
          <p className="writing-meta">
            {post.categoryLabel}
            {POSTS_ARE_DEMO && <span className="demo-mark">Demo</span>}
          </p>
          <h3 className="display">{post.title}</h3>
          <p>{post.excerpt}</p>
          <p className="writing-date">
            {post.date}, {post.readTime}
          </p>
        </div>
      </motion.article>
    </li>
  );
}

/** Articles land on one pile while scrolling. */
export function Writing() {
  const pile = useRef<HTMLOListElement>(null);
  const progress = useStageProgress(pile, ['start 0.12', 'end end'], 0);
  return (
    <section id="research" className="writing" aria-labelledby="writing-title">
      <div className="writing-head">
        <div id="writing-title">
          <RiseText text="Research & blog" className="display section-title" />
        </div>
        <Link href="/blog" className="button">
          All articles
          <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </div>
      <ol ref={pile} className="writing-pile">
        {SHOWN.map((post, i) => (
          <Sheet key={post.id} post={post} index={i} progress={progress} />
        ))}
      </ol>
    </section>
  );
}
