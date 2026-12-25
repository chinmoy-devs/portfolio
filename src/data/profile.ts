export const PROFILE = {
  name: 'Chinmoy Datta',
  role: 'Full Stack Developer & Researcher',
  headline: 'Building intelligent, modern & scalable web experiences',
  /** One sentence or two, cut where the film may pause. */
  introLines: [
    "Hi, I'm Chinmoy Datta.",
    'I engineer high-performance web systems,',
    'distributed architectures,',
    'and modern generative AI experiences',
    'using Next.js, TypeScript, and modern cloud stacks.',
  ],
  email: 'chinmoydattapriom@gmail.com',
  whatsapp: '8801758506585',
  github: 'https://github.com/chinmoy-devs',
  linkedin: 'https://www.linkedin.com/in/chinmoy-datta-priom-7808603a5/',
  /** Put cv.pdf in /public and write '/cv.pdf' here: the Download CV button then appears. */
  cv: null as string | null,
};

/** The particles have a shape for each of these, in this order: see swarm.worker.ts. */
export const SERVICES = [
  {
    title: 'Frontend Engineering',
    subtitle: 'Next.js & Modern UI',
    text: 'Crafting reactive, accessible, and fluid interfaces with Next.js 16, React 19, TypeScript, and Framer Motion.',
    colour: '#38dcff',
  },
  {
    title: 'Backend & Cloud APIs',
    subtitle: 'Node.js, Python, PHP & SQL',
    text: 'Designing robust, secure RESTful architectures, database schemas with PostgreSQL, MySQL & MongoDB, and scalable backend pipelines.',
    colour: '#f56be6',
  },
  {
    title: 'Performance & SEO',
    subtitle: 'Sub-second Loading',
    text: 'Optimizing bundle sizes, Core Web Vitals, server caching, and metadata for maximum search engine visibility.',
    colour: '#ff5c70',
  },
  {
    title: 'Responsive Craft',
    subtitle: 'Any Device, Anywhere',
    text: 'Flawless adaptations across mobile, tablet, laptop, and ultra-wide displays with thoughtful micro-interactions.',
    colour: '#b9abff',
  },
];
