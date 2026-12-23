'use client';

import { motion, useSpring } from 'framer-motion';
import { usePrefersReducedMotion } from '@/lib/motion/hooks';

const SPRING = { stiffness: 220, damping: 14, mass: 0.4 };

/** Pulls its content toward the mouse while it is hovered. */
export function Magnetic({ children, pull = 0.3 }: { children: React.ReactNode; pull?: number }) {
  const reduced = usePrefersReducedMotion();
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);
  // The listener sits on a box that does not move, so the pull cannot feed back
  return (
    <div
      className="inline-block"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse') return;
        const box = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - box.left - box.width / 2) * pull);
        y.set((e.clientY - box.top - box.height / 2) * pull);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <motion.div style={{ x, y }}>{children}</motion.div>
    </div>
  );
}
