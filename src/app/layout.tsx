import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import WhatsAppWidget from '@/components/WhatsAppWidget';
import { PROFILE } from '@/data/profile';
import { SITE_URL } from '@/lib/site';

const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'] });

const TITLE = `${PROFILE.name} • ${PROFILE.role}`;
const DESCRIPTION = `I build 3D websites that move as you scroll. ${PROFILE.promise} Made with ${PROFILE.stack}.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['3D website developer', 'Next.js developer', 'React developer', 'full stack developer', 'Laravel developer', PROFILE.name],
  authors: [{ name: PROFILE.name, url: SITE_URL }],
  creator: PROFILE.name,
  openGraph: { type: 'website', siteName: PROFILE.name, title: TITLE, description: DESCRIPTION, url: '/', locale: 'en_US', images: ['/share.webp'] },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': '/blog/rss.xml' } },
};

/** Sets the saved theme before the first paint. Dark is the default. */
const THEME = `(function(){var d=true;try{d=localStorage.getItem('portfolio-theme')!=='light'}catch(e){}var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} dark`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <SmoothScroll>
          {children}
          <WhatsAppWidget />
        </SmoothScroll>
      </body>
    </html>
  );
}
