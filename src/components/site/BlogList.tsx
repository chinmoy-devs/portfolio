'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { POSTS, POSTS_ARE_DEMO, Post } from '@/data/posts';
import { EASE_OUT } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './blog.css';

const TOPICS: { id: 'all' | Post['category']; label: string }[] = [
  { id: 'all', label: 'All topics' },
  { id: 'ai', label: 'AI & Deep Learning' },
  { id: 'distributed', label: 'Distributed Systems' },
  { id: 'frontend', label: 'Frontend & Web' },
  { id: 'systems', label: 'Systems & Architecture' },
];

export function BlogList() {
  const [term, setTerm] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]['id']>('all');

  const wanted = term.trim().toLowerCase();
  const posts = POSTS.filter(
    (post) =>
      (topic === 'all' || post.category === topic) &&
      [post.title, post.excerpt, ...post.tags].some((text) => text.toLowerCase().includes(wanted))
  );

  return (
    <main className="blog">
      <header className="blog-head">
        <RiseText as="h1" text="Research & blog" className="display blog-title" />
        <Image src="/robots/blue-3.webp" alt="" width={260} height={260} loading="eager" className="blog-robot" />
        <p>
          Visual articles and technical deep dives exploring Generative AI, Distributed Consensus, and Next-Generation Web Architecture.
        </p>
        {POSTS_ARE_DEMO && (
          <p className="blog-note">
            <span className="demo-mark">Demo</span> These are sample entries. The full articles are not written yet.
          </p>
        )}
      </header>

      <div className="blog-tools">
        <label className="blog-search">
          <Search size={20} aria-hidden="true" />
          <span className="sr-only">Search articles</span>
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by title or technology" />
        </label>
        <div className="blog-topics">
          {TOPICS.map(({ id, label }) => (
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
              key={post.id}
              layout="position"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <article>
                <div className="blog-photo">
                  <Image src={post.imageUrl} alt="" fill sizes="(min-width: 1000px) 30vw, (min-width: 640px) 45vw, 92vw" className="object-cover" />
                </div>
                <p className="blog-topic">{post.categoryLabel}</p>
                <h2>{post.title}</h2>
                <p>{post.excerpt}</p>
                <p className="blog-date">
                  {post.date}, {post.readTime}
                </p>
              </article>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </main>
  );
}
