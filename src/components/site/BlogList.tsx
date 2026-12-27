'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { Post, TOPICS, formatDate } from '@/data/posts';
import { EASE_OUT } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './blog.css';

type Choice = 'all' | Post['topic'];
const CHOICES = Object.entries({ all: 'All topics', ...TOPICS }) as [Choice, string][];

export function BlogList({ posts: all }: { posts: Post[] }) {
  const [term, setTerm] = useState('');
  const [topic, setTopic] = useState<Choice>('all');

  const wanted = term.trim().toLowerCase();
  const posts = all.filter(
    (post) =>
      (topic === 'all' || post.topic === topic) &&
      [post.title, post.excerpt, ...post.keywords].some((text) => text.toLowerCase().includes(wanted))
  );

  return (
    <main className="blog">
      <header className="blog-head">
        <RiseText as="h1" text="Blog" className="display blog-title" />
        <Image src="/robots/blue-3.webp" alt="" width={260} height={260} loading="eager" className="blog-robot" />
        <p>
          How AI works, in plain words, and what is new or broken in React, Next.js, PHP and Laravel. Every article lists its sources.
        </p>
      </header>

      <div className="blog-tools">
        <label className="blog-search">
          <Search size={20} aria-hidden="true" />
          <span className="sr-only">Search articles</span>
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by title or technology" />
        </label>
        <div className="blog-topics">
          {CHOICES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={id === topic} onClick={() => setTopic(id)}>
              {label}
            </button>
          ))}
        </div>
        <p role="status" className="sr-only">
          {posts.length} articles
        </p>
      </div>

      {posts.length === 0 && (
        <div className="blog-empty">
          <p>No article matches that.</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              setTerm('');
              setTopic('all');
            }}
          >
            Show all articles
          </button>
        </div>
      )}
      <ul className="blog-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          {posts.map((post) => (
            <motion.li
              key={post.slug}
              layout="position"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <article>
                <div className="blog-photo">
                  <Image src={post.cover} alt="" fill sizes="(min-width: 1000px) 30vw, (min-width: 640px) 45vw, 92vw" className="object-cover" />
                </div>
                <p className="blog-topic">{TOPICS[post.topic]}</p>
                <h2>
                  <Link href={`/blog/${post.slug}`} className="card-link">
                    {post.title}
                  </Link>
                </h2>
                <p>{post.excerpt}</p>
                <p className="blog-date">
                  {formatDate(post.published)}, {post.minutes} min read
                </p>
              </article>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </main>
  );
}
