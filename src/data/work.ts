/** Websites I work on at my company. My own projects are in projects.ts. */
export interface WorkSite {
  /** Also the name of its picture: /public/work/<id>.webp. */
  id: string;
  name: string;
  url: string;
  period: string;
  description: string;
  tags: string[];
}

/** Has its own course material, so it stands apart from the others. */
export const PATHCHORCHA: WorkSite = {
  id: 'pathchorcha',
  name: 'Pathchorcha',
  url: 'https://pathchorcha.com',
  period: '2025 – now',
  description:
    'An online learning platform for Bangladesh: courses, a question bank, quizzes and mock tests for school, university and medical admission, and job exams.',
  tags: ['Next.js', 'React', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL'],
};

export const PORTAL_STACK = ['Laravel', 'MySQL', 'Alpine.js'];

/** All of these get their course material from the study portal. The portal is private: never write its address here. */
export const PORTAL_SITES: Omit<WorkSite, 'tags'>[] = [
  {
    id: 'coursecave',
    name: 'Course Cave',
    url: 'https://coursecave.co.uk',
    period: '2025',
    description: 'Online courses with certificates, from business to health and safety.',
  },
  {
    id: 'freecourses',
    name: 'Free Courses in UK',
    url: 'https://freecoursesinuk.com',
    period: '2025 – Feb 2026',
    description: 'Free courses to learn at your own pace, with a certificate for the CV.',
  },
  {
    id: 'seru',
    name: 'SERU Training Course',
    url: 'https://serutrainingcourse.co.uk',
    period: '2025',
    description: 'Practice questions and timed mock exams for the TfL SERU test.',
  },
  {
    id: 'knowledge-dock',
    name: 'Knowledge Dock',
    url: 'https://knowledgedock.co.uk',
    period: '2025 – Feb 2026',
    description: 'Online courses for new skills and a better career.',
  },
  {
    id: 'openlearning',
    name: 'Open Learning Academy',
    url: 'https://openlearningacademy.co.uk',
    period: '2025',
    description: 'Online courses and course bundles, from child care to accounting.',
  },
];

export const host = (url: string) => new URL(url).host;
