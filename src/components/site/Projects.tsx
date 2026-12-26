'use client';

import { CSSProperties, useRef } from 'react';
import { MotionValue, motion, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { PROFILE } from '@/data/profile';
import { CATEGORIES, PROJECTS, Project } from '@/data/projects';
import { clamp, ease, seg } from '@/lib/motion/math';
import { useStageProgress, useStory, vars } from '@/lib/motion/hooks';
import { RiseText } from '@/components/motion/RiseText';
import { useBlendedPalette } from './palette';
import { Screen } from './Screen';
import './projects.css';

/** The first project of every category, and the steps on which the category changes. */
const FIRST = CATEGORIES.map((category) => PROJECTS.findIndex((project) => project.category === category));
const CHANGES = FIRST.slice(1).map((first) => first - 1);

function Details({ project, index, open, position }: { project: Project; index: number; open: boolean; position: MotionValue<number> }) {
  const d = useTransform(position, (p) => clamp(p - index, -1, 1));
  const opacity = useTransform(d, (v) => 1 - seg(Math.abs(v), 0.08, 0.42));
  const y = useTransform(d, (v) => v * -90);
  return (
    <motion.article className="projects-details" style={{ opacity, y }} inert={!open}>
      <p className="projects-type">{project.type}</p>
      <h3 className="display">{project.name}</h3>
      <p className="projects-tagline">{project.tagline}</p>
      <p className="projects-text">{project.description}</p>
      <ul className="projects-tags">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      {(project.demoUrl || project.githubUrl) && (
        <div className="projects-links">
          {project.demoUrl && (
            <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="button">
              Open live site
              <ArrowUpRight size={19} aria-hidden="true" />
            </a>
          )}
          {project.githubUrl && (
            <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="button button-line">
              <FaGithub size={19} aria-hidden="true" />
              Code
            </a>
          )}
        </div>
      )}
    </motion.article>
  );
}

/** One laptop, all projects: it shuts, spins around once and opens on the next one. Into a new category it also turns a somersault. */
export function Projects() {
  const section = useRef<HTMLElement>(null);
  const { position, active, goTo } = useStory(section, PROJECTS.length);
  const entrance = useStageProgress(section, ['start 0.7', 'start start']);
  const colours = useBlendedPalette(position, PROJECTS);

  // 0 is wide open, 1 is shut. Shut exactly half way, which is when the screen changes
  const shut = useTransform([position, entrance] as MotionValue<number>[], ([p, e]: number[]) =>
    Math.max(seg(Math.abs(p - Math.round(p)), 0.02, 0.4), 1 - seg(e, 0.25, 1, ease.out))
  );
  const category = PROJECTS[active].category;
  const laptop = vars({
    '--lid': useTransform(shut, (v) => `${22 - 112 * v}deg`),
    '--spin': useTransform(position, (p) => `${p * 360}deg`),
    '--shut': shut,
    '--tumble': useTransform(position, (p) => `${-360 * CHANGES.reduce((sum, k) => sum + seg(p - k, 0.2, 0.8), 0)}deg`),
  });
  const words = vars({
    '--category': useTransform(position, (p) => CHANGES.reduce((sum, k) => sum + seg(p - k, 0.1, 0.9), 0)),
    // Faint behind the text, strong while the category changes
    '--strength': useTransform(position, (p) => Math.max(0.36, ...CHANGES.map((k) => 1 - 0.64 * seg(Math.abs(p - k - 0.5), 0.15, 0.5)))),
  });

  return (
    <motion.section ref={section} id="projects" className="projects palette" style={colours} aria-labelledby="projects-title">
      <div className="projects-stage">
        <motion.div className="projects-words display" style={words} aria-hidden="true">
          {CATEGORIES.map((word, i) => (
            <span key={word} style={{ '--i': i, '--letters': word.length } as CSSProperties}>
              {word}
            </span>
          ))}
        </motion.div>

        <div className="projects-top">
          <div id="projects-title">
            <RiseText text="Projects" className="display projects-title" />
          </div>
          <div className="projects-tabs">
            {CATEGORIES.map((name, i) => (
              <button key={name} type="button" aria-pressed={name === category} onClick={() => goTo(FIRST[i])}>
                {name}
              </button>
            ))}
          </div>
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="projects-more">
            <FaGithub size={20} aria-hidden="true" />
            More on GitHub
          </a>
        </div>

        <div className="laptop-scene" aria-hidden="true">
          <motion.div className="laptop" style={laptop}>
            <div className="laptop-lid">
              <div className="laptop-screen">
                {PROJECTS.map((project, i) => (
                  <Screen key={project.id} project={project} open={i === active} near={Math.abs(i - active) < 2} />
                ))}
              </div>
              <div className="laptop-back">
                <svg viewBox="0 0 24 21" fill="none">
                  <path d="M12 2.5 22 19.5H2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <div className="laptop-deck">
              <span className="laptop-keys" />
              <span className="laptop-pad" />
            </div>
          </motion.div>
        </div>

        <div className="projects-copy">
          {PROJECTS.map((project, i) => (
            <Details key={project.id} project={project} index={i} open={i === active} position={position} />
          ))}
        </div>

        <div className="projects-nav">
          {PROJECTS.map(
            (project, i) =>
              project.category === category && (
                <button key={project.id} type="button" aria-pressed={i === active} onClick={() => goTo(i)}>
                  {project.name}
                </button>
              )
          )}
        </div>
      </div>
    </motion.section>
  );
}
