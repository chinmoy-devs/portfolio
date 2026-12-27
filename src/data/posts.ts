/** What a blog card needs. The text of an article and its search settings are in `Article` (lib/posts.ts). */
export const TOPICS = {
  ai: 'AI',
  react: 'React & Next.js',
  php: 'PHP & Laravel',
  bugs: 'Bugs & security',
} as const;

export type Topic = keyof typeof TOPICS;

export interface Post {
  slug: string;
  title: string;
  topic: Topic;
  excerpt: string;
  cover: string;
  coverAlt: string;
  keywords: string[];
  /** ISO dates */
  published: string;
  updated: string;
  minutes: number;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });
