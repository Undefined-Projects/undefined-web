export type GlyphName =
  | 'nosotros' | 'mision' | 'comunidad' | 'trabajo' | 'mundo3d' | 'eventos' | 'noticias' | 'instagram' | 'equipo' | 'aliados' | 'contacto';

export type Section = {
  index: number;
  path: string;
  num: string;
  title: string;
  /** Título con salto de línea para las fichas */
  lines: [string, string?];
  glyph?: GlyphName;
  /** Degradado de fondo de la página */
  bg: string;
  /** Si existe, la sección no tiene página: el menú y la ficha llevan a este enlace externo. */
  externo?: string;
};

/** Instagram de Undefined. Por ahora reemplaza a la sección de Noticias. */
export const INSTAGRAM = 'https://www.instagram.com/undefinedcuu/';
export const INSTAGRAM_USUARIO = '@undefinedcuu';

const pink = (a: number) => `rgba(250,57,186,${a})`;
const blue = (a: number) => `rgba(33,73,142,${a})`;
const violet = (a: number) => `rgba(163,33,152,${a})`;
/** Brillo del fósforo: degradados suaves que se apilan sobre la pantalla y el circuito (ver .page en globals.css). */
const g = (x: string, y: string, c: (a: number) => string, a: number) =>
  `radial-gradient(55% 45% at ${x} ${y}, ${c(a)} 0%, ${c(0)} 72%)`;
const base = 'linear-gradient(transparent, transparent)';

export const SECTIONS: Section[] = [
  { index: 0, path: '/', num: '01', title: 'Undefined', lines: ['Undefined'], bg: base },
  { index: 1, path: '/nosotros', num: '02', title: 'Quiénes somos', lines: ['Quiénes', 'somos'], glyph: 'nosotros',
    bg: [g('85%', '10%', pink, 0.14), g('5%', '95%', blue, 0.122), g('45%', '50%', violet, 0.158), base].join(', ') },
  // Misión y visión desactivada por ahora: su lugar es la Comunidad (/mision redirige a /comunidad, ver next.config.ts).
  { index: 2, path: '/comunidad', num: '03', title: 'Comunidad', lines: ['Comunidad'], glyph: 'comunidad',
    bg: [g('10%', '10%', blue, 0.14), g('95%', '90%', pink, 0.122), g('45%', '50%', violet, 0.158), base].join(', ') },
  // Nuestro trabajo desactivado por ahora: la sección es el Undefined 3D World (/trabajo redirige a /3d, ver next.config.ts).
  { index: 3, path: '/3d', num: '04', title: 'Undefined 3D World', lines: ['Undefined', '3D World'], glyph: 'mundo3d',
    bg: [g('90%', '85%', pink, 0.14), g('10%', '10%', violet, 0.193), g('45%', '50%', violet, 0.14), base].join(', ') },
  { index: 4, path: '/eventos', num: '05', title: 'Nuestros eventos', lines: ['Nuestros', 'eventos'], glyph: 'eventos',
    bg: [g('80%', '15%', pink, 0.175), g('15%', '90%', blue, 0.122), g('45%', '50%', violet, 0.158), base].join(', ') },
  // Noticias desactivada por ahora: la sección lleva a Instagram (/noticias redirige allá, ver next.config.ts).
  { index: 5, path: '/noticias', num: '06', title: 'Instagram', lines: ['Síguenos en', 'Instagram'], glyph: 'instagram', externo: INSTAGRAM,
    bg: [g('85%', '10%', pink, 0.14), g('5%', '95%', blue, 0.122), g('45%', '50%', violet, 0.158), base].join(', ') },
  { index: 6, path: '/equipo', num: '07', title: 'Equipo', lines: ['Equipo'], glyph: 'equipo',
    bg: [g('15%', '15%', pink, 0.133), g('90%', '90%', blue, 0.133), g('45%', '50%', violet, 0.158), base].join(', ') },
  { index: 7, path: '/aliados', num: '08', title: 'Aliados', lines: ['Aliados'], glyph: 'aliados',
    bg: [g('50%', '0%', blue, 0.158), g('80%', '100%', pink, 0.133), g('45%', '50%', violet, 0.158), base].join(', ') },
  { index: 8, path: '/contacto', num: '09', title: 'Hablemos', lines: ['Hablemos'], glyph: 'contacto',
    bg: [g('85%', '50%', pink, 0.158), g('5%', '10%', violet, 0.193), g('45%', '50%', violet, 0.14), base].join(', ') },
];

/** Índice de sección a partir de una ruta (las páginas de detalle cuentan como su sección). */
export function sectionIndexOf(pathname: string): number {
  if (pathname === '/' || pathname === '') return 0;
  const hit = SECTIONS.find((s) => s.index > 0 && (pathname === s.path || pathname.startsWith(s.path + '/')));
  return hit ? hit.index : -1;
}

/** Degradados para las imágenes de marcador (cuando no hay foto). */
export function placeholderBg(seed: number) {
  const x = 10 + ((seed * 17) % 80);
  return `repeating-linear-gradient(to bottom, rgba(0,0,0,.35) 0 1px, transparent 1px 3px), radial-gradient(70% 80% at ${x}% 30%, rgba(250,57,186,.45) 0%, rgba(250,57,186,0) 70%), radial-gradient(70% 80% at 80% 90%, rgba(33,73,142,.6) 0%, rgba(33,73,142,0) 70%), #120a16`;
}
