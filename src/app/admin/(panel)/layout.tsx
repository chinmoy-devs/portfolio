import Link from 'next/link';
import { logout } from '@/app/admin/actions';
import { Logo } from '@/components/site/Logo';
import { requireAdmin } from '@/lib/auth';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="admin-bar">
        <Link href="/admin" aria-label="All articles in the panel">
          <Logo />
        </Link>
        <nav>
          <Link href="/admin">Articles</Link>
          <Link href="/admin/media">Media</Link>
          <a href="/blog" target="_blank">
            See the blog
          </a>
          <form action={logout}>
            <button>Sign out</button>
          </form>
        </nav>
      </header>
      {children}
    </>
  );
}
