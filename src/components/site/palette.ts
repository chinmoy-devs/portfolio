import { MotionValue, useTransform } from 'framer-motion';
import { vars } from '@/lib/motion/hooks';

/** Background, text and accent, once for light and once for dark. CSS class `palette` picks the set. */
export interface Palette {
  light: [string, string, string];
  dark: [string, string, string];
}

/** Colours of a stage that blend from one item to the next. */
export function useBlendedPalette(position: MotionValue<number>, items: Palette[]) {
  const stops = items.map((_, i) => i);
  return vars({
    '--bg-light': useTransform(position, stops, items.map((p) => p.light[0])),
    '--ink-light': useTransform(position, stops, items.map((p) => p.light[1])),
    '--accent-light': useTransform(position, stops, items.map((p) => p.light[2])),
    '--bg-dark': useTransform(position, stops, items.map((p) => p.dark[0])),
    '--ink-dark': useTransform(position, stops, items.map((p) => p.dark[1])),
    '--accent-dark': useTransform(position, stops, items.map((p) => p.dark[2])),
  });
}
