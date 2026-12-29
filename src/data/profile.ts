/** The same facts as on LinkedIn: change both together. */
export const PROFILE = {
  name: 'Chinmoy Datta',
  role: 'Full Stack & 3D Web Developer',
  /** The hero ends this sentence with one field after the other. */
  headline: 'I build 3D websites for',
  fields: ['fashion', 'food', 'gyms', 'cars'],
  promise: 'Design, code, payment and launch, all from one developer.',
  stack: 'Next.js, React, three.js and Laravel',
  fullName: 'Chinmoy Datta Priom',
  company: 'Russkin Bright',
  companyUrl: 'https://russkinbright.com',
  university: 'Leading University',
  city: 'Sylhet',
  /** One sentence or two, cut where the film may pause. */
  introLines: [
    "Hi, I'm Chinmoy Datta.",
    'I build websites in 3D',
    'that move as you scroll,',
    'from a single thread to the Moon,',
    'and everything that runs behind them.',
  ],
  email: 'chinmoydattapriom@gmail.com',
  whatsapp: '8801758506585',
  github: 'https://github.com/chinmoy-devs',
  linkedin: 'https://www.linkedin.com/in/chinmoy-datta-priom-7808603a5/',
  /** Put cv.pdf in /public and write '/cv.pdf' here: the Download CV button then appears. */
  cv: '/cv.pdf' as string | null,
};

/** The cable has a drawing for each of these, in this order: see cableShapes.ts. */
export const SERVICES = [
  {
    title: 'Frontend Engineering',
    subtitle: 'Next.js & Modern UI',
    text: 'Crafting reactive, accessible, and fluid interfaces with Next.js 16, React 19, TypeScript, and Framer Motion.',
    colour: '#38dcff',
  },
  {
    title: 'Backend & Cloud APIs',
    subtitle: 'Laravel, Node.js & SQL',
    text: 'Building secure APIs with Laravel and Node.js, and databases with PostgreSQL, MySQL and MongoDB that stay quick as they grow.',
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
