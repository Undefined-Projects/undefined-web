import localFont from 'next/font/local';

// Hack My Business: Silkscreen (la pixel del sitio, ya cargada como --font-pixel) para titulares,
// la VT323 del HackMeThon 3 para terminal y etiquetas, e IBM Plex Sans (--font-sans) para leer.
const vt = localFont({ src: '../../app/fonts/hm3/vt323-latin-400-normal.woff2', variable: '--hmb-vt', display: 'swap' });

export const fuentesHMB = vt.variable;
