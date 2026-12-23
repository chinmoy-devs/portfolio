import { Navbar } from '@/components/site/Navbar';
import { Hero } from '@/components/site/Hero';
import { About } from '@/components/site/About';
import { Services } from '@/components/site/Services';
import { Skills } from '@/components/site/Skills';
import { Projects } from '@/components/site/Projects';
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
        <About />
        <Services />
        <Skills />
        <Projects />
        <Journey />
        <Writing />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
