'use client';

import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { EASE_OUT } from '@/lib/motion/hooks';

/** Heading whose words swing up out of a mask when it scrolls in. */
export function RiseText({ text, as = 'h2', className }: { text: string; as?: 'h1' | 'h2' | 'h3'; className?: string }) {
  const Tag = motion[as];
  const words = text.split(' ');
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span aria-hidden="true" className="rise-mask">
            <motion.span
              className="inline-block origin-bottom-left"
              variants={{
                hidden: { y: '115%', rotate: 7 },
                show: { y: '0%', rotate: 0, transition: { duration: 1, ease: EASE_OUT } },
              }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </Tag>
  );
}
