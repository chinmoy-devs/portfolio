'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { smoothScrollTo } from '@/lib/motion/smoothScroll';

/** Link that glides when its target is on this page, and navigates otherwise. */
export function SiteLink({ href, onClick, ...props }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        const [path, hash] = href.split('#');
        if (path !== pathname || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        smoothScrollTo(hash ? `#${hash}` : 0);
        window.history.replaceState(null, '', href);
      }}
    />
  );
}
