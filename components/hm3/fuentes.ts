import localFont from 'next/font/local';

// Fuentes del HackMeThon 3 (las mismas del juego), servidas desde el sitio. Licencias en app/fonts/hm3/LICENCIAS.txt.
const pixel = localFont({
  src: [
    { path: '../../app/fonts/hm3/silkscreen-latin-400-normal.woff2', weight: '400' },
    { path: '../../app/fonts/hm3/silkscreen-latin-700-normal.woff2', weight: '700' },
  ],
  variable: '--hm3-px',
  display: 'swap',
});
const vt = localFont({ src: '../../app/fonts/hm3/vt323-latin-400-normal.woff2', variable: '--hm3-vt', display: 'swap' });
const titular = localFont({ src: '../../app/fonts/hm3/montserrat-latin-800-normal.woff2', weight: '800', variable: '--hm3-tit', display: 'swap' });
const firma = localFont({ src: '../../app/fonts/hm3/qwigley-latin-400-normal.woff2', variable: '--hm3-firma', display: 'swap' });

export const fuentesHM3 = [pixel.variable, vt.variable, titular.variable, firma.variable].join(' ');
