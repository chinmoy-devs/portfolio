import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { BlogList } from '@/components/site/BlogList';
import { Footer } from '@/components/site/Footer';
import { JsonLd } from '@/components/site/JsonLd';
import { PROFILE } from '@/data/profile';
import { getPosts } from '@/lib/posts';
import { PERSON, absolute } from '@/lib/site';

const TITLE = `Blog: AI, React, Next.js, PHP and Laravel • ${PROFILE.name}`;
const DESCRIPTION = 'How AI works, in plain words, and what is new or broken in React, Next.js, PHP and Laravel. Every article lists its sources.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['web development blog', 'how AI works', 'Next.js', 'React', 'PHP', 'Laravel'],
  alternates: { canonical: '/blog', types: { 'application/rss+xml': '/blog/rss.xml' } },
  openGraph: { type: 'website', siteName: PROFILE.name, title: TITLE, description: DESCRIPTION, url: '/blog', images: ['/share.webp'] },
};

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <>
      <JsonLd
        data={{
          '@type': 'Blog',
          name: TITLE,
          description: DESCRIPTION,
          url: absolute('/blog'),
          inLanguage: 'en',
          author: PERSON,
          blogPost: posts.map((post) => ({
            '@type': 'BlogPosting',
            headline: post.title,
            url: absolute(`/blog/${post.slug}`),
            datePublished: post.published,
            dateModified: post.updated,
            image: absolute(post.cover),
            author: { '@id': PERSON['@id'] },
          })),
        }}
      />
      <Navbar />
      <BlogList posts={posts} />
      <Footer />
    </>
  );
}
