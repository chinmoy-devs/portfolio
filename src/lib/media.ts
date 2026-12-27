import 'server-only';
import { query } from './db';

export interface Media {
  /** Pictures that came with the site have none; they cannot be deleted here. */
  id: number | null;
  url: string;
  name: string;
  width: number;
  height: number;
  bytes: number;
  /** Titles of the articles that show it */
  usedIn: string[];
}

/** Uploaded pictures, the newest first, then those that came with the articles of the site. */
export async function listMedia(): Promise<Media[]> {
  const [{ rows: images }, { rows: posts }] = await Promise.all([
    query<{ id: number; type: string; name: string; width: number; height: number; bytes: number }>(
      'select id, type, name, width, height, octet_length(data) as bytes from images order by id desc'
    ),
    query<{ title: string; cover: string; body: string }>('select title, cover, body from posts'),
  ]);
  const usedIn = (path: string) => posts.filter((post) => post.cover.startsWith(path) || post.body.includes(path)).map(({ title }) => title);
  const ofTheSite = new Set(posts.flatMap((post) => [post.cover, ...post.body.match(/\/blog\/[\w-]+\.webp/g) ?? []]).filter((url) => url.startsWith('/blog/')));
  return [
    ...images.map(({ type, ...image }) => ({
      ...image,
      url: `/media/${image.id}-${image.width}x${image.height}.${type.replace('image/', '')}`,
      usedIn: usedIn(`/media/${image.id}-`),
    })),
    ...[...ofTheSite].map((url) => ({ id: null, url, name: url.replace('/blog/', ''), width: 1600, height: 1000, bytes: 0, usedIn: usedIn(url) })),
  ];
}
