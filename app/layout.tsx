import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { IBM_Plex_Mono, IBM_Plex_Sans, Silkscreen } from 'next/font/google';

// Fuentes del estilo terminal (las mismas de undefinedclub.org/hackmethon).
// next/font las descarga al compilar y las sirve desde el propio sitio: el visitante no se conecta a Google.
const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '600'], style: ['normal', 'italic'], variable: '--font-sans', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-mono', display: 'swap' });
const pixel = Silkscreen({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-pixel', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://www.undfinedclub.org'),
  title: { default: 'Undefined', template: '%s · Undefined' },
  description: '[TAGLINE DEL CLUB — una línea que diga qué es Undefined]',
  openGraph: { title: 'Undefined', siteName: 'Undefined', locale: 'es_MX', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0A070C', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${mono.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        {/* Dentro de una terminal del 3D World (iframe del mismo sitio): se ocultan menú, barras y marco. Va antes de pintar para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(window.self!==window.top&&window.parent.location.origin===location.origin)document.documentElement.classList.add('embebido')}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
