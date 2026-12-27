'use client';

import { useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Mail, Moon, Sun } from 'lucide-react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { TOPICS } from '@/data/posts';
import { PROFILE, SERVICES } from '@/data/profile';
import { CATEGORIES, PROJECTS } from '@/data/projects';
import { PATHCHORCHA, PORTAL_SITES } from '@/data/work';
import { TIMELINE } from '@/data/timeline';
import { toggleTheme } from '@/lib/motion/theme';
import { useLatestPosts } from './LatestPosts';
import { SiteLink } from './SiteLink';
import { GROUPS } from './Skills';

type Tools = {
  /** Puts the thing back and scrolls on. */
  onTour: () => void;
};
type Thing = {
  /** What it is, on its label in the room. */
  label: string;
  title: string;
  /** Colour of the card's edge: that of the thing. */
  colour: string;
  Body: (tools: Tools) => React.ReactNode;
};

/** Parts of a card rise one after the other. */
export const Rise = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <motion.div
    className={className}
    variants={{ closed: { opacity: 0, y: 26 }, open: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } } }}
  >
    {children}
  </motion.div>
);

const Go = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Rise>
    <SiteLink href={href} className="button">
      {children}
      <ArrowRight size={19} aria-hidden="true" />
    </SiteLink>
  </Rise>
);
const Out = ({ href, icon: Icon, line, children }: { href: string; icon: React.ElementType; line?: boolean; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={`button${line ? ' button-line' : ''}`}>
    <Icon size={19} aria-hidden="true" />
    {children}
  </a>
);

const Service = ({ index }: { index: number }) => (
  <>
    <Rise>
      <p className="room-lead">{SERVICES[index].subtitle}</p>
    </Rise>
    <Rise>
      <p>{SERVICES[index].text}</p>
    </Rise>
    <Go href="/#services">What I do</Go>
  </>
);

const HOME_CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const HOME_DAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'long' });
const everySecond = (notify: () => void) => {
  const timer = window.setInterval(notify, 1000);
  return () => window.clearInterval(timer);
};

function Clock() {
  const [time, day] = useSyncExternalStore(
    everySecond,
    () => `${HOME_CLOCK.format(Date.now())}|${HOME_DAY.format(Date.now())}`,
    () => '|'
  ).split('|');
  return (
    <>
      <Rise>
        <p className="room-time display">{time}</p>
      </Rise>
      <Rise>
        <p>{day}, Bangladesh time (GMT+6).</p>
      </Rise>
      <Go href="/#contact">Send me a message</Go>
    </>
  );
}

export const THINGS: Record<string, Thing> = {
  monitor: {
    label: 'Monitor',
    title: 'My projects',
    colour: '#028bef',
    Body: () => (
      <>
        <ul className="room-list">
          {CATEGORIES.map((category) => {
            const projects = PROJECTS.filter((project) => project.category === category);
            return (
              <li key={category}>
                <Rise className="room-row">
                  <i style={{ background: projects[0].light[2] }} />
                  <b>{category}</b>
                  <span>{projects.map(({ name }) => name).join(', ')}</span>
                </Rise>
              </li>
            );
          })}
          <li>
            <Rise className="room-row">
              <i style={{ background: '#028bef' }} />
              <b>At work</b>
              <span>{[PATHCHORCHA, ...PORTAL_SITES].map(({ name }) => name).join(', ')}</span>
            </Rise>
          </li>
        </ul>
        <Go href="/#projects">See all projects</Go>
      </>
    ),
  },
  keyboard: {
    label: 'Keyboard',
    title: 'My tools',
    colour: '#ffc53d',
    Body: () => (
      <>
        {GROUPS.map(({ title, skills }) => (
          <Rise key={title}>
            <h3>{title}</h3>
            <ul className="room-keys">
              {skills.map(([name, Icon]) => (
                <li key={name}>
                  <Icon size={17} aria-hidden="true" />
                  {name}
                </li>
              ))}
            </ul>
          </Rise>
        ))}
        <Go href="/#skills">See my skills</Go>
      </>
    ),
  },
  mug: {
    label: 'Coffee mug',
    title: 'Let’s talk over coffee',
    colour: '#ff6b57',
    Body: () => (
      <>
        <Rise>
          <p>Tell me what you want to build. Write to me on WhatsApp or by email.</p>
        </Rise>
        <Rise className="room-buttons">
          <Out href={`https://wa.me/${PROFILE.whatsapp}`} icon={FaWhatsapp}>
            WhatsApp
          </Out>
          <a href={`mailto:${PROFILE.email}`} className="button button-line">
            <Mail size={19} aria-hidden="true" />
            Email
          </a>
        </Rise>
      </>
    ),
  },
  laptop: { label: 'Laptop', title: SERVICES[0].title, colour: '#35c48d', Body: () => <Service index={0} /> },
  server: { label: 'Server', title: SERVICES[1].title, colour: '#35c48d', Body: () => <Service index={1} /> },
  pc: { label: 'Computer', title: SERVICES[2].title, colour: '#b04dff', Body: () => <Service index={2} /> },
  window: { label: 'Window', title: SERVICES[3].title, colour: '#59b8ff', Body: () => <Service index={3} /> },
  books: {
    label: 'Books',
    title: 'My articles',
    colour: '#ff6b57',
    Body: () => (
      <>
        <ul className="room-list">
          {useLatestPosts().slice(0, 3).map(({ slug, title, topic, minutes }) => (
            <li key={slug}>
              <Rise className="room-post">
                <SiteLink href={`/blog/${slug}`}>
                  <b>{title}</b>
                </SiteLink>
                <span>
                  {TOPICS[topic]}, {minutes} min read
                </span>
              </Rise>
            </li>
          ))}
        </ul>
        <Go href="/blog">Read the blog</Go>
      </>
    ),
  },
  robot: {
    label: 'Robot',
    title: 'Hi, I’m the AI in this room',
    colour: '#028bef',
    Body: () => (
      <>
        <Rise>
          <p>I look after the server. Chinmoy builds modern generative AI experiences with Next.js, TypeScript and modern cloud stacks.</p>
        </Rise>
        <Go href="/#contact">Plan an AI project</Go>
      </>
    ),
  },
  lamp: {
    label: 'Lamp',
    title: 'Day or night?',
    colour: '#ffc53d',
    Body: () => (
      <>
        <Rise>
          <p>The room follows this website: it is day in the light theme and night in the dark one. Try it.</p>
        </Rise>
        <Rise>
          <button type="button" className="button" onClick={(e) => toggleTheme(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2)}>
            <Sun size={19} className="hidden dark:block" aria-hidden="true" />
            <Moon size={19} className="dark:hidden" aria-hidden="true" />
            <span className="hidden dark:inline">Make it day</span>
            <span className="dark:hidden">Make it night</span>
          </button>
        </Rise>
      </>
    ),
  },
  plant: {
    label: 'Plant',
    title: 'How I grew',
    colour: '#35c48d',
    Body: () => (
      <>
        <ul className="room-list">
          {TIMELINE.slice(0, 3).map(({ id, period, role }) => (
            <li key={id}>
              <Rise className="room-post">
                <span>{period}</span>
                <b>{role}</b>
              </Rise>
            </li>
          ))}
        </ul>
        <Go href="/#experience">See my journey</Go>
      </>
    ),
  },
  sign: {
    label: 'Name on the wall',
    title: PROFILE.name,
    colour: '#ffc53d',
    Body: () => (
      <>
        <Rise>
          <p className="room-lead">{PROFILE.role}</p>
        </Rise>
        <Rise>
          <p>
            {PROFILE.headline} {PROFILE.fields.slice(0, -1).join(', ')} and {PROFILE.fields.at(-1)}. {PROFILE.promise}
          </p>
        </Rise>
        <Rise className="room-buttons">
          <Out href={PROFILE.linkedin} icon={FaLinkedin}>
            LinkedIn
          </Out>
          <Out href={PROFILE.github} icon={FaGithub} line>
            GitHub
          </Out>
        </Rise>
      </>
    ),
  },
  sofa: {
    label: 'Sofa',
    title: 'Sit down, I’ll introduce myself',
    colour: '#028bef',
    Body: ({ onTour }) => (
      <>
        <Rise>
          <p>{PROFILE.introLines.slice(1).join(' ')}</p>
        </Rise>
        <Rise>
          <button type="button" className="button" onClick={onTour}>
            Go on with the tour
            <ArrowRight size={19} aria-hidden="true" />
          </button>
        </Rise>
      </>
    ),
  },
  chair: {
    label: 'Chair',
    title: 'Work with me',
    colour: '#028bef',
    Body: () => (
      <>
        <Rise>
          <p>Follow my work or send me a message on LinkedIn.</p>
        </Rise>
        <Rise>
          <Out href={PROFILE.linkedin} icon={FaLinkedin}>
            Open LinkedIn
          </Out>
        </Rise>
      </>
    ),
  },
  poster: {
    label: 'Code poster',
    title: 'My code is on GitHub',
    colour: '#0b0d12',
    Body: () => (
      <>
        <Rise>
          <p>Have a look at my repositories and what I am working on.</p>
        </Rise>
        <Rise>
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="button">
            <FaGithub size={19} aria-hidden="true" />
            {PROFILE.github.replace('https://', '')}
            <ArrowUpRight size={19} aria-hidden="true" />
          </a>
        </Rise>
      </>
    ),
  },
  clock: { label: 'Clock', title: 'My time right now', colour: '#ff6b57', Body: () => <Clock /> },
};
