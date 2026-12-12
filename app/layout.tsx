import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { IBM_Plex_Mono, IBM_Plex_Sans, Silkscreen } from 'next/font/google';

// Fuentes del estilo terminal (las mismas de undefinedclub.org/hackmethon).
// next/font las descarga al compilar y las sirve desde el propio sitio: el visitante no se conecta a Google.
const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-sans', display: 'swap' });
// La cursiva solo sale en lemas y citas: va aparte y sin precarga, así se descarga solo en las páginas que la usan.
const sansCursiva = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '600'], style: ['italic'], variable: '--font-sans-cursiva', display: 'swap', preload: false });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-mono', display: 'swap' });
const pixel = Silkscreen({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-pixel', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://undefinedclub.org'),
  title: { default: 'Undefined', template: '%s · Undefined' },
  description: 'Defined your Undefined',
  openGraph: { title: 'Undefined', siteName: 'Undefined', locale: 'es_MX', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0A070C', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${sansCursiva.variable} ${mono.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        {/* Dentro de una terminal del 3D World (iframe del mismo sitio): se ocultan menú, barras y marco. Va antes de pintar para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(window.self!==window.top&&window.parent.location.origin===location.origin)document.documentElement.classList.add('embebido')}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
