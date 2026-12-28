import type { Palette } from '@/components/site/palette';

/** In the order of the page. */
export const CATEGORIES = ['Fashion', 'Food', 'Lifestyle', 'Nature'] as const;

export interface Project extends Palette {
  /** Also the name of its pictures: /public/projects/<id>-1.webp, -2 and -3, made by tools/projects. */
  id: string;
  name: string;
  category: (typeof CATEGORIES)[number];
  tagline: string;
  description: string;
  tags: string[];
  type: string;
  demoUrl?: string;
  githubUrl?: string;
}

const STORY = ['Next.js 16', 'React 19', 'TypeScript', 'three.js', 'Lenis'];

/**
 * Sorted by category: the page goes through them in this order.
 * Palettes are [background, text, accent]. Only here, in Services, Writing and Contact does the site leave blue, black and white.
 */
export const PROJECTS: Project[] = [
  {
    id: 'suto',
    name: 'Suto',
    category: 'Fashion',
    tagline: 'From one thread to a jamdani',
    description:
      'Suto is Bengali for thread. Pull it, and it takes you through Bangladesh: the river, the cotton, the colour, the loom and the patterns of the jamdani.',
    tags: [...STORY, 'GLSL'],
    type: '3D scroll story',
    demoUrl: 'https://suto-gules.vercel.app/',
    light: ['#ffd3cf', '#3d0308', '#b30f22'],
    dark: ['#33040a', '#ffe2df', '#ff6b6f'],
  },
  {
    id: 'dotola',
    name: 'Dotola',
    category: 'Fashion',
    tagline: 'A house of cloth with two floors',
    description:
      'A clothing house you walk through: saris and wedding wear downstairs, panjabis and suits upstairs. 24 garments are cut from paper patterns and sewn while you watch. Open one to see its fabric, colours, sizes and threads. No photos.',
    tags: [...STORY, 'GLSL', 'Blender'],
    type: '3D clothing shop',
    demoUrl: 'https://dotola.vercel.app/',
    light: ['#f4ead3', '#2b120f', '#9c1530'],
    dark: ['#211512', '#f8edd8', '#e3bd6c'],
  },
  {
    id: 'hirok',
    name: 'Hirok',
    category: 'Fashion',
    tagline: 'The life of a diamond',
    description:
      'A concept for a diamond shop. Go down into a cave, break the wall, cut the stone and carry it back into the light. No video and no downloaded 3D models.',
    tags: [...STORY, 'GLSL', 'Web Audio'],
    type: '3D landing page',
    demoUrl: 'https://hirok-lilac.vercel.app/',
    light: ['#cde8fd', '#04253f', '#0271c4'],
    dark: ['#032440', '#dff1ff', '#3aa9fb'],
  },
  {
    id: 'prohor',
    name: 'Prohor',
    category: 'Fashion',
    tagline: 'A watch, told from the inside',
    description:
      'Eight prohor of a day inside one mechanical watch: the spring, the wheels, the ruby, the tick, the heart, the tourbillon and the moon.',
    tags: [...STORY, 'Web Audio'],
    type: '3D scroll story',
    demoUrl: 'https://prohor-psi.vercel.app/',
    light: ['#eedcc4', '#2e1c08', '#8f5312'],
    dark: ['#241708', '#f9ead6', '#e8a65a'],
  },
  {
    id: 'roop',
    name: 'Roop',
    category: 'Fashion',
    tagline: 'Make-up, put together',
    description:
      'Roop is Bengali for beauty, and for form. Lipstick, eyeliner, mascara, powder, eyeshadow, brush and nail polish come together piece by piece, then open as one flower in the colours you choose.',
    tags: [...STORY, 'GLSL'],
    type: '3D scroll story',
    demoUrl: 'https://roop-makeup.vercel.app/',
    light: ['#f4cbd9', '#37081b', '#ad1248'],
    dark: ['#35121f', '#ffe3eb', '#ff7ba3'],
  },
  {
    id: 'burger',
    name: 'Burger',
    category: 'Food',
    tagline: 'A universe you can hold in two hands',
    description:
      'One long flight through a burger. The bun is a golden planet, the patty a star, the cheese a square moon. They line up, meet with a bang, and are gone in five bites.',
    tags: [...STORY, 'Web Audio'],
    type: '3D scroll story',
    demoUrl: 'https://burger-lemon-eight.vercel.app/',
    light: ['#f3d3ff', '#2b0540', '#8d1fc4'],
    dark: ['#250638', '#f6e2ff', '#d27bff'],
  },
  {
    id: 'pizza',
    name: 'Pizza',
    category: 'Food',
    tagline: 'Two thousand years in eight slices',
    description:
      'From the ash of Vesuvius to an oven in Naples: the history of pizza in ten chapters, cut into eight slices.',
    tags: [...STORY, 'GLSL'],
    type: '3D scroll story',
    demoUrl: 'https://pizza-two-ruddy.vercel.app/',
    light: ['#ffdcae', '#371b02', '#a85000'],
    dark: ['#2c1603', '#ffecd2', '#ff9f3d'],
  },
  {
    id: 'chumuk',
    name: 'Chumuk',
    category: 'Food',
    tagline: 'One sip, and you fall in',
    description:
      'A restaurant inside a cup of coffee. Fall through Italy, India, Bangladesh, Thailand, China and Japan to one round table, read the menu there and fill an order slip for the waiter. No photos, every dish is made in code.',
    tags: [...STORY, 'GLSL'],
    type: '3D website for a restaurant',
    demoUrl: 'https://chumuk-six.vercel.app/',
    light: ['#bfeeda', '#04291d', '#08704c'],
    dark: ['#05291e', '#d9f8ea', '#3fd39b'],
  },
  {
    id: 'blink',
    name: 'Blink',
    category: 'Food',
    tagline: 'How a website is made',
    description:
      'From the first blinking line to the first sale: plan, design, colour, code, payment, test and launch. The hero is the text cursor, and it builds a shop for a tea seller in Sreemangal.',
    tags: [...STORY, 'Web Audio'],
    type: '3D scroll story',
    demoUrl: 'https://blink-xi-five.vercel.app/',
    light: ['#ffe9a3', '#2c2100', '#8a6500'],
    dark: ['#261d02', '#fff1c4', '#ffc933'],
  },
  {
    id: 'heft',
    name: 'Heft',
    category: 'Lifestyle',
    tagline: 'A gym you can walk through',
    description:
      'Walk through the gym from the first plate to the last machine. Then build your own week and book a free first session.',
    tags: STORY,
    type: '3D website for a gym',
    demoUrl: 'https://heft-gym.vercel.app/',
    light: ['#dfe6d0', '#1b2208', '#566b12'],
    dark: ['#181d0a', '#eef4df', '#c3e04c'],
  },
  {
    id: 'spark',
    name: 'Spark',
    category: 'Lifestyle',
    tagline: 'The evolution of cars, from inside the engine',
    description:
      'From a steam wagon at walking speed to 407 km/h and on to silence: nine cars and nine engines, taken apart while they run. Even the engine sound is made in code.',
    tags: [...STORY, 'Web Audio'],
    type: '3D scroll story',
    demoUrl: 'https://spark-beige-omega.vercel.app/',
    light: ['#ffd9c7', '#38130a', '#d93f12'],
    dark: ['#2b0f08', '#ffe5da', '#ff7347'],
  },
  {
    id: 'rickshaw',
    name: 'Rickshaw',
    category: 'Lifestyle',
    tagline: 'One wheel through Dhaka',
    description:
      'One turning wheel carries you through old Dhaka and the painted world of its rickshaws, in eleven chapters. Every painting is drawn by code, none was photographed.',
    tags: [...STORY, 'GLSL'],
    type: '3D scroll story',
    demoUrl: 'https://rickshaw-eight.vercel.app/',
    light: ['#ffd0ea', '#3a0424', '#c2107a'],
    dark: ['#330520', '#ffe0f1', '#ff6fbd'],
  },
  {
    id: 'beyond-the-sky',
    name: 'Beyond the Sky',
    category: 'Nature',
    tagline: 'A boy, his father and the Moon',
    description:
      'A short film in eight chapters. A boy on a rooftop in Bangladesh asks his father whether he will see their roof from the Moon. Twenty-eight years later he turns around.',
    tags: ['React 19', 'TypeScript', 'Vite', 'three.js', 'GSAP', 'Web Audio'],
    type: 'Scroll-driven short film',
    demoUrl: 'https://beyond-the-sky-theta.vercel.app/',
    light: ['#dcd9ff', '#15104a', '#4a3bd6'],
    dark: ['#120e3a', '#e8e5ff', '#a196ff'],
  },
  {
    id: 'fota',
    name: 'Fota',
    category: 'Nature',
    tagline: 'The journey of one drop of water',
    description:
      'One drop of water, from the ice of the Himalaya through Bangladesh to the sea, and back: the Padma, the ilish, the rain, the dew and the Sundarban on its way.',
    tags: [...STORY, 'GLSL'],
    type: '3D scroll story',
    demoUrl: 'https://fota-rho.vercel.app/',
    light: ['#c2eef2', '#042a30', '#04757f'],
    dark: ['#03262b', '#d5f8fb', '#3bd0dc'],
  },
  {
    id: 'last-tree',
    name: 'The Last Tree',
    category: 'Nature',
    tagline: 'I stood still. The world moved around me.',
    description:
      'One century beside a river in Bengal, 1926 to 2026, told by a tree. All artwork is drawn by the code, and all sound is made in the browser.',
    tags: [...STORY, 'Web Audio'],
    type: '3D scroll story',
    demoUrl: 'https://the-last-tree-umber.vercel.app/',
    light: ['#cdeec0', '#0f2a08', '#3a7a1c'],
    dark: ['#0f2409', '#e0f7d6', '#85d65f'],
  },
];
