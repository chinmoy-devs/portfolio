'use client';

import { useRef } from 'react';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { Globe } from 'lucide-react';
import type { IconType } from 'react-icons';
import {
  SiExpress,
  SiFramer,
  SiGit,
  SiJavascript,
  SiLaravel,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNodedotjs,
  SiPhp,
  SiPostgresql,
  SiPostman,
  SiPython,
  SiReact,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
} from 'react-icons/si';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './skills.css';

type Skill = [name: string, icon: IconType | typeof Globe];

const GROUPS: { title: string; skills: Skill[] }[] = [
  {
    title: 'Frontend',
    skills: [
      ['Next.js 16', SiNextdotjs],
      ['React 19', SiReact],
      ['TypeScript', SiTypescript],
      ['Tailwind CSS', SiTailwindcss],
      ['Framer Motion', SiFramer],
      ['JavaScript (ES6+)', SiJavascript],
    ],
  },
  {
    title: 'Backend',
    skills: [
      ['Python', SiPython],
      ['PHP', SiPhp],
      ['Laravel', SiLaravel],
      ['PostgreSQL', SiPostgresql],
      ['MySQL', SiMysql],
      ['Node.js', SiNodedotjs],
      ['Express.js', SiExpress],
      ['MongoDB', SiMongodb],
      ['REST APIs', Globe],
    ],
  },
  {
    title: 'Tools',
    skills: [
      ['Git & GitHub', SiGit],
      ['Vercel', SiVercel],
      ['Postman', SiPostman],
    ],
  },
];

/** Scattered start of chip n: an even spiral around the middle of the screen, the same on every visit. */
const scatter = (n: number) => {
  const angle = n * 2.4;
  const reach = 0.35 + 0.65 * Math.sqrt((n + 1) / 18);
  // Whole numbers: the last decimals of sin and cos differ between Node and browsers
  return { x: Math.round(Math.cos(angle) * reach * 46), y: Math.round(Math.sin(angle) * reach * 40), turn: ((n * 67) % 90) - 45 };
};

function Chip({ skill: [name, Icon], n, progress }: { skill: Skill; n: number; progress: MotionValue<number> }) {
  const from = scatter(n);
  const away = useTransform(progress, (p) => 1 - seg(p, 0.12 + (n % 6) * 0.035, 0.62 + (n % 6) * 0.05, ease.inOut));
  const x = useTransform(away, (v) => `${from.x * v}vw`);
  const y = useTransform(away, (v) => `${from.y * v}svh`);
  const rotate = useTransform(away, (v) => from.turn * v);
  const scale = useTransform(away, (v) => 1 + v * 0.35);
  return (
    <motion.li className="skills-chip" style={{ x, y, rotate, scale }}>
      <Icon size={24} aria-hidden="true" color="var(--blue)" />
      {name}
    </motion.li>
  );
}

/** Every tool floats around loosely, then finds its place in a group. */
export function Skills() {
  const section = useRef<HTMLElement>(null);
  const progress = useStageProgress(section, ['start 0.6', 'end end']);
  const labels = useTransform(progress, (p) => seg(p, 0.62, 0.8));
  const offsets = GROUPS.map((_, g) => GROUPS.slice(0, g).reduce((sum, { skills }) => sum + skills.length, 0));

  return (
    <section ref={section} className="skills" aria-labelledby="skills-title">
      <div className="skills-stage">
        <div id="skills-title">
          <RiseText text="Tools I work with" className="display section-title" />
        </div>
        <div className="skills-groups">
          {GROUPS.map(({ title, skills }, g) => (
            <div key={title}>
              <motion.h3 className="display" style={{ opacity: labels }}>
                {title}
              </motion.h3>
              <ul>
                {skills.map((skill, i) => (
                  <Chip key={skill[0]} skill={skill} n={offsets[g] + i} progress={progress} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
