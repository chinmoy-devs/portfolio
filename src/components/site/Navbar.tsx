'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { BookOpen, LayoutGrid, Mail, Moon, Route, Sun, UserRound, Workflow } from 'lucide-react';
import { holdScroll } from '@/lib/motion/smoothScroll';
import { toggleTheme } from '@/lib/motion/theme';
import { Logo } from './Logo';
import { NavDrop } from './NavDrop';
import { SiteLink } from './SiteLink';
import './navbar.css';

/** What the link says, where it leads, the id of the part of the home page from which on it is the active one, and its icon. */
const LINKS = [
  ['About', '/#about', 'about', UserRound],
  ['Process', '/#process', 'process', Workflow],
  ['Projects', '/#projects', 'projects', LayoutGrid],
  ['Journey', '/#experience', 'experience', Route],
  ['Blog', '/blog', 'research', BookOpen],
  ['Contact', '/#contact', 'contact', Mail],
] as const;

/** The link of the part that is in the middle of the screen. None at the top of the home page. */
function useActiveLink() {
  const pathname = usePathname();
  const [active, setActive] = useState<string>();
  useEffect(() => {
    if (pathname !== '/') return;
    const find = () => {
      const middle = window.innerHeight * 0.5;
      const passed = LINKS.filter(([, , id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= middle);
      setActive(passed.at(-1)?.[1]);
    };
    find();
    window.addEventListener('scroll', find, { passive: true });
    window.addEventListener('resize', find);
    return () => {
      window.removeEventListener('scroll', find);
      window.removeEventListener('resize', find);
    };
  }, [pathname]);
  return pathname === '/' ? active : LINKS.find(([, href]) => pathname.startsWith(href))?.[1];
}

/** The lower edge of the bar is liquid: a drop hangs from the active link, and flows to the one under the mouse. */
export function Navbar() {
  const active = useActiveLink();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [pointed, setPointed] = useState<string>();
  const menuButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const target = scrolled ? (pointed ?? active) : undefined;

  useEffect(() => {
    // Two thresholds, so the bar never flickers around one
    const onScroll = () => setScrolled((was) => window.scrollY > (was ? 20 : 60));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const wide = window.matchMedia('(min-width: 768px)');
    const close = () => setOpen(false);
    holdScroll(true);
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      holdScroll(false);
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header className="nav" data-scrolled={scrolled} data-open={open}>
      <div ref={bar} className="nav-bar">
        <NavDrop bar={bar} target={target} icon={LINKS.find(([, href]) => href === target)?.[3]} onClick={() => setOpen(!open)} />
        <SiteLink href="/" className="nav-name" onClick={() => setOpen(false)}>
          <Logo />
          Chinmoy Datta
        </SiteLink>
        <nav aria-label="Main" className="nav-links" onPointerLeave={() => setPointed(undefined)}>
          {LINKS.map(([label, href]) => (
            <SiteLink
              key={href}
              href={href}
              aria-current={href === active || undefined}
              data-lit={href === target || undefined}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(href)}
            >
              {label}
            </SiteLink>
          ))}
        </nav>
        <button
          type="button"
          className="icon-button"
          aria-label="Switch between light and dark"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            toggleTheme(box.left + box.width / 2, box.top + box.height / 2);
          }}
        >
          <Sun size={21} className="hidden dark:block" aria-hidden="true" />
          <Moon size={21} className="dark:hidden" aria-hidden="true" />
        </button>
        <button
          ref={menuButton}
          type="button"
          className="nav-toggle"
          data-lit={(target && !open) || undefined}
          aria-expanded={open}
          aria-controls="nav-panel"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <nav id="nav-panel" aria-label="Menu" className="nav-panel" inert={!open}>
        {LINKS.map(([label, href, , Icon], i) => (
          <SiteLink
            key={href}
            href={href}
            className="display"
            aria-current={href === active || undefined}
            style={{ transitionDelay: open ? `${0.08 + i * 0.05}s` : '0s' }}
            onClick={() => {
              setOpen(false);
              holdScroll(false);
            }}
          >
            <Icon size="0.62em" strokeWidth={2.6} aria-hidden="true" />
            {label}
          </SiteLink>
        ))}
      </nav>
    </header>
  );
}
