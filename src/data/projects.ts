import type { Palette } from '@/components/site/palette';

export type ScreenKind = 'shop' | 'board' | 'image' | 'scan' | 'mesh' | 'charts';

export interface Project extends Palette {
  id: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  type: string;
  screen: ScreenKind;
  /** Real projects: a picture in /public, and the links. */
  image?: string;
  demoUrl?: string;
  githubUrl?: string;
  /** Sample entry that a real project still has to replace. Shows a "Demo" mark. */
  demo?: boolean;
}

/** Palettes are [background, text, accent]. Only here, in Services, Writing and Contact does the site leave blue, black and white. */
export const PROJECTS: Project[] = [
  {
    id: 'novastore',
    name: 'NovaStore',
    tagline: 'High-Scale Headless Commerce',
    description:
      'An ultra-fast headless e-commerce ecosystem built with Next.js 16, Stripe checkout integration, real-time stock webhooks, and an administrative sales analytics dashboard.',
    tags: ['Next.js 16', 'TypeScript', 'Stripe API', 'Tailwind CSS', 'MongoDB'],
    type: 'Full Stack Platform',
    screen: 'shop',
    demo: true,
    light: ['#ffd9c7', '#38130a', '#e8481c'],
    dark: ['#2b0f08', '#ffe5da', '#ff7347'],
  },
  {
    id: 'syncpulse',
    name: 'SyncPulse',
    tagline: 'Collaborative Agile Workspace',
    description:
      'A collaborative Kanban workspace with real-time bidirectional updates via WebSockets, multi-member sprint workflows, drag-and-drop mechanics, and activity logs.',
    tags: ['React 19', 'Node.js', 'Socket.io', 'Express', 'Mongoose'],
    type: 'Real-time SaaS',
    screen: 'board',
    demo: true,
    light: ['#cde8fd', '#04253f', '#028bef'],
    dark: ['#032440', '#dff1ff', '#3aa9fb'],
  },
  {
    id: 'synthia',
    name: 'Synthia',
    tagline: 'Creative Neural Interface',
    description:
      'An AI-powered digital studio generating high-fidelity creative visual assets from natural language prompts, featuring image editing, preset filters, and cloud storage.',
    tags: ['Next.js', 'OpenAI API', 'Tailwind', 'PyTorch', 'Prisma'],
    type: 'AI SaaS & Research',
    screen: 'image',
    demo: true,
    light: ['#ffd0f6', '#3a0637', '#c013b4'],
    dark: ['#33082f', '#ffe1fa', '#ff6cf0'],
  },
  {
    id: 'neurovision',
    name: 'NeuroVision',
    tagline: 'Computer Vision & Clinical Model',
    description:
      'A medical imaging research tool utilizing deep convolutional networks to detect anomalies in real-time scans.',
    tags: ['Python', 'TensorFlow', 'Next.js', 'FastAPI', 'OpenCV'],
    type: 'AI & Computer Vision',
    screen: 'scan',
    demo: true,
    light: ['#c4f1e4', '#04291f', '#057a5b'],
    dark: ['#04251d', '#d5fbef', '#3fe0b0'],
  },
  {
    id: 'chainmesh',
    name: 'ChainMesh',
    tagline: 'Byzantine Fault Tolerant Mesh',
    description:
      'A high-throughput distributed consensus engine supporting leaderless peer-to-peer validation under packet-loss networks.',
    tags: ['Go', 'WebSockets', 'Distributed Systems', 'Docker', 'Rust'],
    type: 'Systems & Network',
    screen: 'mesh',
    demo: true,
    light: ['#ffe9a3', '#2c2100', '#8a6500'],
    dark: ['#261d02', '#fff1c4', '#ffc933'],
  },
  {
    id: 'devpulse',
    name: 'DevPulse',
    tagline: 'Developer Analytics & Insights',
    description:
      'A high-performance developer insights platform combining Core Web Vitals telemetry, AST code bundle analysis, and an integrated Markdown tech publishing engine.',
    tags: ['Next.js 16', 'TypeScript', 'Tailwind', 'PostgreSQL', 'Prisma'],
    type: 'DevTool & Blog Engine',
    screen: 'charts',
    demo: true,
    light: ['#dcd4ff', '#1c0f4a', '#5a2ee0'],
    dark: ['#180d3d', '#e9e3ff', '#a78bff'],
  },
];
