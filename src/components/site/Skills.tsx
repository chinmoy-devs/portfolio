'use client';

import { useEffect, useRef } from 'react';
import { MotionValue, motion, useMotionValue, useTransform } from 'framer-motion';
import { Globe } from 'lucide-react';
import type { IconType } from 'react-icons';
import {
  SiAlpinedotjs,
  SiExpress,
  SiFramer,
  SiGit,
  SiJavascript,
  SiLaravel,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNodedotjs,
  SiOpencv,
  SiPandas,
  SiPhp,
  SiPostgresql,
  SiPostman,
  SiPython,
  SiReact,
  SiTailwindcss,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
} from 'react-icons/si';
import { ease, seg } from '@/lib/motion/math';
import { useStageProgress } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import './skills.css';

type Skill = [name: string, icon: IconType | typeof Globe];

export const GROUPS: { title: string; skills: Skill[] }[] = [
  {
    title: 'Frontend',
    skills: [
      ['Next.js 16', SiNextdotjs],
      ['React 19', SiReact],
      ['three.js', SiThreedotjs],
      ['TypeScript', SiTypescript],
      ['Tailwind CSS', SiTailwindcss],
      ['Alpine.js', SiAlpinedotjs],
      ['Framer Motion', SiFramer],
      ['JavaScript (ES6+)', SiJavascript],
    ],
  },
  {
    title: 'Backend',
    skills: [
      ['Laravel', SiLaravel],
      ['PHP', SiPhp],
      ['PostgreSQL', SiPostgresql],
      ['MySQL', SiMysql],
      ['Node.js', SiNodedotjs],
      ['Express.js', SiExpress],
      ['MongoDB', SiMongodb],
      ['Python', SiPython],
      ['Pandas', SiPandas],
      ['OpenCV', SiOpencv],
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

const COUNT = GROUPS.reduce((sum, { skills }) => sum + skills.length, 0);
type Rest = { x: number; y: number; w: number; h: number };

/** Spot of chip n on a globe that has turned by `angle`, -1 to 1 in every direction. The belt stays free for the title. */
const onGlobe = (n: number, angle: number) => {
  const y = 1 - (2 * (n + 0.5)) / COUNT;
  const r = Math.sqrt(1 - y * y);
  const a = n * 2.4 + angle;
  const z = Math.cos(a) * r;
  return { x: Math.sin(a) * (0.55 + 0.45 * r), y: Math.sign(y) * (0.36 + 0.64 * Math.abs(y)) + z * 0.1, z };
};

function Chip({ skill: [name, Icon], n, progress, rest }: { skill: Skill; n: number; progress: MotionValue<number>; rest: MotionValue<Rest[]> }) {
  const delay = (n % 6) * 0.03;
  const place = useTransform(() => {
    const p = progress.get();
    const away = 1 - seg(p, 0.5 + delay, 0.78 + delay, ease.inOut);
    const home = rest.get()[n];
    if (!home || !away) return { x: 0, y: 0, z: 0, near: 1, away };
    const { x, y, z } = onGlobe(n, p * 7);
    const open = seg(p, 0, 0.24, ease.out);
    const depth = 1 / (1.55 - z * 0.55);
    return {
      x: (x * home.w * 0.4 * depth * (2.4 - 1.4 * open) - home.x) * away,
      y: (y * home.h * 0.34 * depth * (2.4 - 1.4 * open) - home.y) * away,
      z,
      near: 1 + (depth * (home.w > 900 ? 1.6 : 1.3) - 1) * away,
      away,
    };
  });
  const x = useTransform(place, (v) => v.x);
  const y = useTransform(place, (v) => v.y);
  const scale = useTransform(place, (v) => v.near);
  const opacity = useTransform(place, (v) => 1 - 0.36 * (1 - v.z) * v.away);
  const zIndex = useTransform(place, (v) => Math.round(v.z * 10) + 10);
  return (
    <motion.li className="skills-chip" style={{ x, y, scale, opacity, zIndex }}>
      <Icon size={24} aria-hidden="true" color="var(--blue)" />
      {name}
    </motion.li>
  );
}

/** The tools circle around the title like planets, then everything finds its place. */
export function Skills() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rest = useMotionValue<Rest[]>([]);
  const progress = useStageProgress(section, ['start 0.7', 'end end']);
  const labels = useTransform(progress, (p) => seg(p, 0.78, 0.92));
  const titleAway = useTransform(progress, (p) => 1 - seg(p, 0.48, 0.74, ease.inOut));
  const titleX = useTransform(() => -(rest.get()[COUNT]?.x ?? 0) * titleAway.get());
  const titleY = useTransform(() => -(rest.get()[COUNT]?.y ?? 0) * titleAway.get());
  const offsets = GROUPS.map((_, g) => GROUPS.slice(0, g).reduce((sum, { skills }) => sum + skills.length, 0));

  // Where every chip belongs, measured from the middle of the stage. Offsets ignore the running transforms
  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    const measure = () => {
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      rest.set(
        [...box.querySelectorAll<HTMLElement>('.skills-chip, .skills-title')].sort(
          (a, b) => Number(a.matches('.skills-title')) - Number(b.matches('.skills-title'))
        ).map((chip) => ({
          x: chip.offsetLeft + chip.offsetWidth / 2 - w / 2,
          y: chip.offsetTop + chip.offsetHeight / 2 - h * 0.54,
          w,
          h,
        }))
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [rest]);

  return (
    <section ref={section} id="skills" className="skills" aria-labelledby="skills-title">
      <div ref={stage} className="skills-stage">
        <motion.div id="skills-title" className="skills-title" style={{ x: titleX, y: titleY }}>
          <RiseText text="Tools I work with" className="display section-title" />
        </motion.div>
        <div className="skills-groups">
          {GROUPS.map(({ title, skills }, g) => (
            <div key={title}>
              <motion.h3 className="display" style={{ opacity: labels }}>
                {title}
              </motion.h3>
              <ul>
                {skills.map((skill, i) => (
                  <Chip key={skill[0]} skill={skill} n={offsets[g] + i} progress={progress} rest={rest} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
