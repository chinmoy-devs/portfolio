import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import WhatsAppWidget from '@/components/WhatsAppWidget';
import { PROFILE } from '@/data/profile';

const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'] });

export const metadata: Metadata = {
  title: `${PROFILE.name} • ${PROFILE.role}`,
  description: `I build 3D websites that move as you scroll. ${PROFILE.promise} Made with ${PROFILE.stack}.`,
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
