import 'server-only';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Topic } from '@/data/posts';

const FOLDER = join(process.cwd(), 'content/blog');

/** The articles that come with the site: a head of `name: value` lines between two `---`, then Markdown. */
export function readArticles() {
  return readdirSync(FOLDER)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => {
      const [, head, body] = readFileSync(join(FOLDER, name), 'utf8').replaceAll('\r\n', '\n').match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/)!;
      const field = (key: string) => head.match(new RegExp(`^${key}: (.+)$`, 'm'))?.[1].trim() ?? '';
      const slug = name.replace(/^\d+-|\.md$/g, '');
      return {
        slug,
        title: field('title'),
        topic: field('topic') as Topic,
        excerpt: field('excerpt'),
        body: body.trim(),
        cover: `/blog/${slug}.webp`,
        coverAlt: field('coverAlt'),
        metaTitle: field('metaTitle'),
        metaDescription: field('metaDescription'),
        keywords: field('keywords').split(', ').filter(Boolean),
        published: new Date(field('date')).toISOString(),
        updated: new Date(field('date')).toISOString(),
      };
    });
}
