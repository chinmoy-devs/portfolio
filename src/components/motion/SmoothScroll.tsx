'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { MotionConfig, cancelFrame, frame } from 'framer-motion';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { usePrefersReducedMotion } from '@/lib/motion/hooks';
import { holdScroll, setLenis } from '@/lib/motion/smoothScroll';

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const pathname = usePathname();

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    setLenis(lenis);
    // Runs in Motion's own frame loop, so scroll and scroll-linked motion land in the same frame
    const update = ({ timestamp }: { timestamp: number }) => lenis.raf(timestamp);
    frame.update(update, true);
    return () => {
      cancelFrame(update);
      lenis.destroy();
      setLenis(null);
    };
  }, [reduced]);

  // Drops leftover momentum, so a new page never opens mid-glide
  useEffect(() => {
    holdScroll(true);
    holdScroll(false);
  }, [pathname]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
