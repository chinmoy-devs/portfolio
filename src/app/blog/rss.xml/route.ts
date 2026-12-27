import { PROFILE } from '@/data/profile';
import { getPosts } from '@/lib/posts';
import { absolute } from '@/lib/site';

export const dynamic = 'force-static';

const xml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function GET() {
  const items = (await getPosts()).map(
    (post) => `<item><title>${xml(post.title)}</title><link>${absolute(`/blog/${post.slug}`)}</link><guid>${absolute(`/blog/${post.slug}`)}</guid><pubDate>${new Date(post.published).toUTCString()}</pubDate><description>${xml(post.excerpt)}</description></item>`
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(PROFILE.name)}: Blog</title><link>${absolute('/blog')}</link><description>AI, React, Next.js, PHP and Laravel, in plain words.</description><language>en</language>${items.join('')}</channel></rss>`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } }
  );
}
