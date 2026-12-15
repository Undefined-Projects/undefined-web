import localFont from 'next/font/local';

// Hardware Labs: Silkscreen (--font-pixel, ya cargada en el sitio) para titulares, la VT323 del
// HackMeThon 3 para terminal y etiquetas, e IBM Plex Sans (--font-sans) para leer.
const vt = localFont({ src: '../../app/fonts/hm3/vt323-latin-400-normal.woff2', variable: '--hwl-vt', display: 'swap' });

export const fuentesHWL = vt.variable;
