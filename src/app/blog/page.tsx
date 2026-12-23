import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { BlogList } from '@/components/site/BlogList';
import { Footer } from '@/components/site/Footer';

export const metadata: Metadata = { title: 'Research & Blog • Chinmoy Datta' };

export default function BlogPage() {
  return (
    <>
      <Navbar />
      <BlogList />
      <Footer />
    </>
  );
}
