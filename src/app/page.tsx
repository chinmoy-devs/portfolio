import { Navbar } from '@/components/site/Navbar';
import { Hero } from '@/components/site/Hero';
import { Services } from '@/components/site/Services';
import { Skills } from '@/components/site/Skills';
import { Projects } from '@/components/site/Projects';
import { Work } from '@/components/site/Work';
import { Build } from '@/components/site/Build';
import { Journey } from '@/components/site/Journey';
import { Writing } from '@/components/site/Writing';
import { Contact } from '@/components/site/Contact';
import { Footer } from '@/components/site/Footer';
import { JsonLd } from '@/components/site/JsonLd';
import { LatestPosts } from '@/components/site/LatestPosts';
import { PROFILE } from '@/data/profile';
import { getPosts } from '@/lib/posts';
import { PERSON, SITE_URL } from '@/lib/site';

export default async function Home() {
  const posts = (await getPosts()).slice(0, 4);
  return (
    <LatestPosts posts={posts}>
      <JsonLd
        data={{
          '@graph': [
            { ...PERSON, description: PROFILE.promise, sameAs: [PROFILE.github, PROFILE.linkedin] },
            { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: PROFILE.name, inLanguage: 'en', publisher: { '@id': PERSON['@id'] } },
          ],
        }}
      />
      <Navbar />
      <main>
        <Hero />
        <Services />
        <Skills />
        <Build />
        <Projects />
        <Work />
        <Journey />
        <Writing />
        <Contact />
      </main>
      <Footer />
    </LatestPosts>
  );
}
