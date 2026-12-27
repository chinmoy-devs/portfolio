import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Post, Topic } from '@/data/posts';
import { readArticles } from './articleFiles';
import { HAS_DB, query } from './db';
import { countMinutes } from './markdown';

export interface Article extends Post {
  body: string;
  metaTitle: string;
  metaDescription: string;
}

interface Row {
  id: number;
  slug: string;
  title: string;
  topic: Topic;
  excerpt: string;
  body: string;
  cover: string;
  cover_alt: string;
  meta_title: string;
  meta_description: string;
  keywords: string[];
  status: 'draft' | 'published';
  published_at: Date | null;
  updated_at: Date;
}

const toArticle = (row: Row): Article => ({
  slug: row.slug,
  title: row.title,
  topic: row.topic,
  excerpt: row.excerpt,
  body: row.body,
  cover: row.cover,
  coverAlt: row.cover_alt,
  metaTitle: row.meta_title,
  metaDescription: row.meta_description,
  keywords: row.keywords,
  published: (row.published_at ?? row.updated_at).toISOString(),
  updated: row.updated_at.toISOString(),
  minutes: countMinutes(row.body),
});

/** Kept until something is saved in the admin panel, which clears everything with this tag. */
export const POSTS_TAG = 'posts';

const fromDatabase = unstable_cache(
  async () => {
    const { rows } = await query<Row>("select * from posts where status = 'published' order by published_at desc, id");
    return rows.map(toArticle);
  },
  ['articles-1'],
  { tags: [POSTS_TAG] }
);

/** All published articles, the newest first. */
export async function getArticles(): Promise<Article[]> {
  if (HAS_DB) return fromDatabase();
  return readArticles().map((article) => ({ ...article, minutes: countMinutes(article.body) }));
}

/** The same without the texts, for lists that go to the browser. */
export async function getPosts(): Promise<Post[]> {
  return (await getArticles()).map(({ slug, title, topic, excerpt, cover, coverAlt, keywords, published, updated, minutes }) => ({
    slug, title, topic, excerpt, cover, coverAlt, keywords, published, updated, minutes,
  }));
}

/** Where an article went whose address was changed in the admin panel. */
export async function findMoved(slug: string) {
  if (!HAS_DB) return;
  const { rows } = await query<{ slug: string }>("select slug from posts where $1 = any(old_slugs) and status = 'published' limit 1", [slug]);
  return rows[0]?.slug;
}

/* ---------- For the admin panel only ---------- */

export interface AdminPost extends Omit<Article, 'published'> {
  id: number;
  status: 'draft' | 'published';
  published: string | null;
}

const toAdminPost = (row: Row): AdminPost => {
  return { ...toArticle(row), id: row.id, status: row.status, published: row.published_at?.toISOString() ?? null };
};

export async function listAdminPosts() {
  const { rows } = await query<Row>("select * from posts order by status, published_at desc nulls first, id");
  return rows.map(toAdminPost);
}

export async function getAdminPost(id: number) {
  const { rows } = await query<Row>('select * from posts where id = $1', [id]);
  return rows[0] && toAdminPost(rows[0]);
}
