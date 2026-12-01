import type { GlyphName } from './sections';

/** Trazos de los pictogramas de cada sección (viewBox 0 0 96 96). Los usan <Glyph/> y scripts/glyphs.mjs. */
export const GLYPHS: Record<GlyphName, { d: string; dots: [number, number, number][] }> = {
  nosotros: { d: 'M12 86 V60 H34 V52 H62 V60 H84 V86', dots: [[28, 36, 6], [48, 26, 6], [68, 36, 6]] },
  mision: { d: 'M14 70 V14 H70 M82 26 V82 H26 M48 4 V22 M48 74 V92 M4 48 H22 M74 48 H92', dots: [[48, 48, 7]] },
  trabajo: { d: 'M14 88 V34 H62 V88 Z M26 34 V22 H74 V76 H62 M38 22 V10 H86 V64 H74', dots: [[38, 61, 6]] },
  eventos: { d: 'M14 70 V22 H82 V82 H26 M14 40 H82 M32 12 V30 M64 12 V30', dots: [[58, 62, 7]] },
  noticias: { d: 'M22 54 H42 V74 M22 34 H62 V74 M22 14 H82 V74', dots: [[22, 74, 7]] },
  // Cubo de alambre (Undefined 3D World) con su arista trasera punteada.
  mundo3d: { d: 'M16 32 L48 16 L80 32 V68 L48 84 L16 68 Z M16 32 L48 48 L80 32 M48 48 V84', dots: [[48, 48, 5], [32, 25, 2.5], [64, 25, 2.5]] },
  // Cámara de Instagram: cuadro redondeado, lente y flash; centrado en el lienzo.
  instagram: {
    d: 'M34 16 H62 A18 18 0 0 1 80 34 V62 A18 18 0 0 1 62 80 H34 A18 18 0 0 1 16 62 V34 A18 18 0 0 1 34 16 Z M63 48 A15 15 0 1 1 33 48 A15 15 0 1 1 63 48 Z',
    dots: [[66, 30, 4.5]],
  },
  comunidad: { d: 'M48 26 L20 70 H76 Z', dots: [[48, 22, 9], [18, 72, 9], [78, 72, 9]] },
  equipo: { d: 'M12 86 V60 H44 V86 M52 86 V60 H84 V86', dots: [[28, 32, 8], [68, 32, 8]] },
  aliados: { d: 'M38 58 H14 V14 H58 V38 M58 38 H82 V82 H38 V58', dots: [[48, 48, 6]] },
  contacto: { d: 'M26 64 H14 V14 H82 V64 H50 V80 H30 V70', dots: [[34, 40, 5], [48, 40, 5], [62, 40, 5]] },
};

/** Filtro "a lápiz" (#uc-pencil): trazo tembloroso con textura de grafito. */
export const PENCIL_FILTER = {
  attrs: { x: '-10%', y: '-10%', width: '120%', height: '120%' },
  steps: [
    ['feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: 2, seed: 7, result: 'wob' }],
    ['feDisplacementMap', { in: 'SourceGraphic', in2: 'wob', scale: 4.5, xChannelSelector: 'R', yChannelSelector: 'G', result: 'shaky' }],
    ['feTurbulence', { type: 'fractalNoise', baseFrequency: '1.2', numOctaves: 1, seed: 3, result: 'grit' }],
    ['feColorMatrix', { in: 'grit', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.3', result: 'gritA' }],
    ['feComposite', { in: 'shaky', in2: 'gritA', operator: 'in' }],
  ] as const,
};

/** Imagen ya renderizada del pictograma (blanco, 320px, generada con scripts/glyphs.mjs) que usan las vistas previas del carrusel 3D. */
export const glyphImage = (name: GlyphName) => `/previews/${name}.webp`;
