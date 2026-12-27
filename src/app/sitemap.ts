import type { MetadataRoute } from 'next';
import { getPosts } from '@/lib/posts';
import { absolute } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const newest = posts.map(({ updated }) => updated).sort().at(-1);
  return [
    { url: absolute('/'), lastModified: newest, priority: 1 },
    { url: absolute('/blog'), lastModified: newest, priority: 0.8 },
    ...posts.map((post) => ({ url: absolute(`/blog/${post.slug}`), lastModified: post.updated, priority: 0.7, images: [absolute(post.cover)] })),
  ];
}
