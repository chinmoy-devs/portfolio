'use server';

import { refresh, revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { TOPICS, Topic } from '@/data/posts';
import { requireAdmin, signIn, signOut } from '@/lib/auth';
import { query } from '@/lib/db';
import { listMedia } from '@/lib/media';
import { POSTS_TAG } from '@/lib/posts';

export async function login(_: string | undefined, form: FormData) {
  const problem = await signIn(String(form.get('password') ?? ''));
  if (problem) return problem;
  redirect('/admin');
}

export async function logout() {
  await signOut();
  redirect('/admin/login');
}

export interface PostInput {
  id: number | null;
  slug: string;
  title: string;
  topic: Topic;
  excerpt: string;
  body: string;
  cover: string;
  coverAlt: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  status: 'draft' | 'published';
}

/** What is wrong with an article, or nothing. A draft may be unfinished. */
function findProblem(post: PostInput) {
  const texts = [post.slug, post.title, post.excerpt, post.body, post.cover, post.coverAlt, post.metaTitle, post.metaDescription, ...post.keywords];
  if (texts.some((text) => typeof text !== 'string') || !Object.hasOwn(TOPICS, post.topic) || !['draft', 'published'].includes(post.status))
    return 'Something in the form is not valid.';
  if (!post.title) return 'Give the article a title.';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug) || post.slug.length > 100) return 'The address may only have small letters, numbers and single dashes.';
  if (post.cover && !/^\/(blog|media)\/[\w.-]+$/.test(post.cover)) return 'Upload the cover picture here.';
  if (post.body.length > 200_000) return 'The text is too long.';
  if (post.status === 'draft') return;
  if (!post.excerpt) return 'Write a short summary before you publish.';
  if (!post.body) return 'Write the text before you publish.';
  if (!post.cover) return 'Add a cover picture before you publish.';
  if (!post.coverAlt) return 'Say what is on the cover picture before you publish.';
}

/** Makes every page that lists or shows articles anew, also pages built before there was a database. */
function showChanges() {
  updateTag(POSTS_TAG);
  revalidatePath('/', 'layout');
  revalidatePath('/sitemap.xml');
  revalidatePath('/blog/rss.xml');
}

export async function savePost(input: PostInput): Promise<{ problem?: string; id?: number }> {
  await requireAdmin();
  const problem = findProblem(input);
  if (problem) return { problem };
  const values = [
    input.slug, input.title, input.topic, input.excerpt, input.body, input.cover, input.coverAlt,
    input.metaTitle, input.metaDescription, input.keywords.slice(0, 20), input.status,
  ];
  try {
    const { rows } = input.id
      ? await query<{ id: number }>(
          // The old address of an article that was online leads to the new one
          `update posts set
             old_slugs = case when slug <> $1 and published_at is not null then array_append(array_remove(old_slugs, $1), slug) else old_slugs end,
             slug = $1, title = $2, topic = $3, excerpt = $4, body = $5, cover = $6, cover_alt = $7, meta_title = $8, meta_description = $9, keywords = $10, status = $11,
             published_at = case when $11 = 'published' then coalesce(published_at, now()) else published_at end,
             updated_at = now()
           where id = $12 returning id`,
          [...values, input.id]
        )
      : await query<{ id: number }>(
          `insert into posts (slug, title, topic, excerpt, body, cover, cover_alt, meta_title, meta_description, keywords, status, published_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, case when $11 = 'published' then now() end) returning id`,
          values
        );
    if (!rows[0]) return { problem: 'This article was deleted.' };
    showChanges();
    return { id: rows[0].id };
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return { problem: 'Another article already has this address.' };
    console.error(error);
    return { problem: 'It could not be saved. Try again.' };
  }
}

export async function deletePost(id: number) {
  await requireAdmin();
  await query('delete from posts where id = $1', [id]);
  showChanges();
  redirect('/admin');
}

/** Takes a picture that the browser has already made small, and returns its address. */
export async function uploadImage(form: FormData): Promise<{ problem?: string; url?: string }> {
  await requireAdmin();
  const file = form.get('file');
  const [width, height] = [Number(form.get('width')), Number(form.get('height'))];
  if (!(file instanceof File) || ![width, height].every((side) => Number.isInteger(side) && side > 0 && side <= 4000)) return { problem: 'That is not a picture.' };
  const data = Buffer.from(await file.arrayBuffer());
  // The first bytes tell what a file really is
  const kind = data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : data.toString('latin1', 0, 3) === '\xff\xd8\xff' ? 'jpeg' : null;
  if (!kind) return { problem: 'Only WebP and JPEG pictures can be saved.' };
  const name = String(form.get('name') ?? '').slice(0, 120) || 'picture';
  const { rows } = await query<{ id: number }>('insert into images (type, name, width, height, data) values ($1, $2, $3, $4, $5) returning id', [
    `image/${kind}`, name, width, height, data,
  ]);
  return { url: `/media/${rows[0].id}-${width}x${height}.${kind}` };
}

export async function getMedia() {
  await requireAdmin();
  return listMedia();
}

/** A picture that an article shows is only deleted when that was confirmed (`anyway`). */
export async function deleteImage(id: number, anyway: boolean): Promise<{ usedIn?: string[] }> {
  await requireAdmin();
  const usedIn = (await listMedia()).find((image) => image.id === id)?.usedIn ?? [];
  if (usedIn.length && !anyway) return { usedIn };
  await query('delete from images where id = $1', [id]);
  refresh();
  return {};
}

/** Shows new uploads in the list. */
export async function refreshMedia() {
  await requireAdmin();
  refresh();
}
