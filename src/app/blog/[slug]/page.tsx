import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Footer } from '@/components/site/Footer';
import { JsonLd } from '@/components/site/JsonLd';
import { Navbar } from '@/components/site/Navbar';
import { PROFILE } from '@/data/profile';
import { TOPICS, formatDate } from '@/data/posts';
import { countWords, findHeadings, toHtml } from '@/lib/markdown';
import { findMoved, getArticles } from '@/lib/posts';
import { PERSON, absolute } from '@/lib/site';
import './article.css';

type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => (await getArticles()).find((article) => article.slug === slug);

export async function generateStaticParams() {
  return (await getArticles()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await find((await params).slug);
  if (!article) return {};
  const title = article.metaTitle || article.title;
  const description = article.metaDescription || article.excerpt;
  const url = `/blog/${article.slug}`;
  const images = [{ url: article.cover, alt: article.coverAlt }];
  return {
    title: `${title} • ${PROFILE.name}`,
    description,
    keywords: article.keywords,
    alternates: { canonical: url },
    robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    openGraph: {
      type: 'article',
      siteName: PROFILE.name,
      locale: 'en_US',
      title,
      description,
      url,
      images,
      publishedTime: article.published,
      modifiedTime: article.updated,
      authors: [PROFILE.name],
      section: TOPICS[article.topic],
      tags: article.keywords,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await find(slug);
  if (!article) {
    const moved = await findMoved(slug);
    if (moved) permanentRedirect(`/blog/${moved}`);
    notFound();
  }

  const url = absolute(`/blog/${slug}`);
  const headings = findHeadings(article.body);
  const others = (await getArticles()).filter((other) => other.slug !== slug);
  const related = [...others.filter(({ topic }) => topic === article.topic), ...others.filter(({ topic }) => topic !== article.topic)].slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          '@graph': [
            {
              '@type': 'BlogPosting',
              '@id': `${url}#article`,
              headline: article.title,
              description: article.metaDescription || article.excerpt,
              image: [absolute(article.cover)],
              datePublished: article.published,
              dateModified: article.updated,
              author: PERSON,
              publisher: { '@id': PERSON['@id'] },
              mainEntityOfPage: url,
              articleSection: TOPICS[article.topic],
              keywords: article.keywords.join(', '),
              wordCount: countWords(article.body),
              inLanguage: 'en',
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                ['Home', '/'],
                ['Blog', '/blog'],
                [article.title, `/blog/${slug}`],
              ].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
            },
          ],
        }}
      />
      <Navbar />
      <main className="article">
        <article>
          <header className="article-head">
            <Link href="/blog" className="article-back">
              <ArrowLeft size={19} aria-hidden="true" />
              All articles
            </Link>
            <h1 className="display">{article.title}</h1>
            <p className="article-lead">{article.excerpt}</p>
            <p className="article-meta">
              <b>{TOPICS[article.topic]}</b>
              <span>{PROFILE.name}</span>
              <time dateTime={article.published}>{formatDate(article.published)}</time>
              <span>{article.minutes} min read</span>
            </p>
          </header>
          <div className="article-cover">
            <Image src={article.cover} alt={article.coverAlt} fill preload sizes="(min-width: 1300px) 1240px, 94vw" className="object-cover" />
          </div>
          <div className="article-columns">
            {headings.length > 2 && (
              <nav className="article-contents" aria-label="In this article">
                <p>In this article</p>
                <ol>
                  {headings.map(({ id, label }) => (
                    <li key={id}>
                      <a href={`#${id}`}>{label}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="article-text" dangerouslySetInnerHTML={{ __html: toHtml(article.body) }} />
          </div>
        </article>
        <section className="article-more" aria-labelledby="more-title">
          <div className="article-more-head">
            <h2 id="more-title" className="display">
              Read next
            </h2>
            <Link href="/blog" className="button">
              All articles
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
          <ul>
            {related.map((post) => (
              <li key={post.slug}>
                <div className="article-more-photo">
                  <Image src={post.cover} alt="" fill sizes="(min-width: 900px) 30vw, 94vw" className="object-cover" />
                </div>
                <p>{TOPICS[post.topic]}</p>
                <h3>
                  <Link href={`/blog/${post.slug}`} className="card-link">
                    {post.title}
                  </Link>
                </h3>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
