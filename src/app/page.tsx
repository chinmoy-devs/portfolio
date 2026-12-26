import { Navbar } from '@/components/site/Navbar';
import { Hero } from '@/components/site/Hero';
import { Services } from '@/components/site/Services';
import { Skills } from '@/components/site/Skills';
import { Projects } from '@/components/site/Projects';
import { Build } from '@/components/site/Build';
import { Journey } from '@/components/site/Journey';
import { Writing } from '@/components/site/Writing';
import { Contact } from '@/components/site/Contact';
import { Footer } from '@/components/site/Footer';

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Services />
        <Skills />
        <Projects />
        <Build />
        <Journey />
        <Writing />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
