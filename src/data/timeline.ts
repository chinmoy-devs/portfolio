/** The same jobs, schools and dates as on LinkedIn: change both together. */
export interface TimelineItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  description?: string;
  highlights?: string[];
  skills?: string[];
}

export const TIMELINE: TimelineItem[] = [
  {
    id: 'russkin-bright',
    period: 'Mar 2024 – Present',
    role: 'Full-stack Web Developer',
    organization: 'Russkin Bright',
    location: 'Sylhet',
    description: 'I work on e-learning platforms: first the move from WordPress to Laravel, now a new platform for Bangladesh.',
    highlights: [
      'Led the move of an existing WordPress system to Laravel.',
      'Helping build a new e-learning platform with React, Node.js and PostgreSQL.',
      'Trying out and adding automation, so that daily work goes faster.',
    ],
    skills: ['Laravel', 'Alpine.js', 'React', 'Node.js', 'PostgreSQL'],
  },
  {
    id: 'bsc-cse',
    period: '2020 – 2023',
    role: 'B.Sc. in Computer Science and Engineering',
    organization: 'Leading University',
    location: 'Sylhet',
  },
  {
    id: 'hsc',
    period: '2017 – 2019',
    role: 'Higher Secondary Certificate, Science',
    organization: 'Dakshin Surma Government College',
    location: 'Sylhet',
  },
  {
    id: 'ssc',
    period: '2008 – 2016',
    role: 'Secondary School Certificate, Science',
    organization: 'Sylhet Government Pilot High School',
    location: 'Sylhet',
  },
];
