/**
 * El faro perdido: un islote en medio del océano, con el faro al centro y un muelle al sur.
 * Al este, cruzando un puente, la isla del HackMeThon con los pilares de cada edición.
 * El mapa se genera en código (80×48). Cada celda es un carácter:
 *
 *   Suelos (se camina)          Paredes                       No se camina
 *   .  piso del faro (techo)    F  muro exterior del faro     ~  mar (y todo lo que queda fuera del mapa)
 *   r  roca del islote (cielo)  I  muro interior del faro
 *   d  muelle de madera (cielo) V  ventana (vista a la tormenta)
 *   p  puente de madera         R  peñasco
 *   h  plaza de la isla del     E  escalera de caracol (centro)
 *      HackMeThon               H  pilar de una edición del HackMeThon
 *   P  puerta (se cruza abajo; arriba sigue el muro del faro)
 */
export const ANCHO = 80;
export const ALTO = 48;
export const CX = 24;
export const CY = 24;

/** Radio del islote según el ángulo: una costa irregular, siempre igual. */
const radioIsla = (a: number) => 12.5 + 1.8 * Math.sin(3 * a + 0.4) + 1.1 * Math.sin(5 * a + 1.7) + 0.6 * Math.sin(9 * a);

/** Isla del HackMeThon: al este del faro, con una plaza al centro y un pilar por edición. */
export const HM = { x: 62, y: 24 };
const radioHM = (a: number) => 7.4 + 0.9 * Math.sin(3 * a + 1.1) + 0.5 * Math.sin(5 * a + 0.3);
/** Celdas de los pilares. La 1.ª edición tiene su lugar reservado al norte de la plaza (se construye cuando lleguen sus datos). */
export const PILARES = { hm2: { x: 63, y: 27 } } as const;
export const LUGAR_HM1 = { x: 63, y: 20 };

function generar(): string[] {
  const filas: string[][] = [];
  for (let y = 0; y < ALTO; y++) {
    const fila: string[] = [];
    for (let x = 0; x < ANCHO; x++) {
      const dx = x + 0.5 - CX, dy = y + 0.5 - CY;
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      let c = '~';
      if (d < 0.95) c = 'E';
      else if (d < 2.7) c = '.';
      else if (d < 3.5) c = 'I';
      else if (d < 4.4) c = 'F';
      else if (d < radioIsla(a)) c = 'r';
      else {
        const hx = x + 0.5 - HM.x, hy = y + 0.5 - HM.y, hd = Math.hypot(hx, hy);
        if (hd < 4.6) c = 'h';
        else if (hd < radioHM(Math.atan2(hy, hx))) c = 'r';
      }
      // Ventanas al este, oeste y norte (en los dos anillos del muro).
      if ((c === 'I' || c === 'F') && (Math.abs(dy) < 0.8 || (Math.abs(dx) < 0.8 && dy < 0))) c = 'V';
      fila.push(c);
    }
    filas.push(fila);
  }
  // Puerta al sur (2 celdas de ancho) que atraviesa ambos anillos.
  for (let y = CY; y < CY + 6; y++) for (const x of [CX - 1, CX]) {
    if ('FV'.includes(filas[y][x])) filas[y][x] = 'P';
    else if (filas[y][x] === 'I') filas[y][x] = '.';
  }
  // Muelle hacia el sur.
  for (let y = CY + 6; y < CY + 22; y++) for (const x of [CX - 1, CX]) if (filas[y][x] === '~' || filas[y][x] === 'r') filas[y][x] = 'd';
  // Puente de madera del islote del faro a la isla del HackMeThon (cruza el mar hacia el este).
  for (let x = CX + 5; x < HM.x; x++) for (const y of [CY - 1, CY]) if (filas[y][x] === '~') filas[y][x] = 'p';
  // Pilares de las ediciones.
  for (const { x, y } of Object.values(PILARES)) filas[y][x] = 'H';
  // Peñascos repartidos por la costa.
  for (const [x, y] of [[13, 17], [33, 14], [36, 27], [12, 29], [18, 35], [31, 34], [26, 11]] as const) if (filas[y][x] === 'r') filas[y][x] = 'R';
  return filas.map((f) => f.join(''));
}

export const MAPA = generar();

export const celda = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO) return '~';
  return MAPA[yi][xi];
};
export const ES_PARED = new Set(['F', 'I', 'V', 'R', 'E', 'H']);
export const esPared = (x: number, y: number) => ES_PARED.has(celda(x, y));
export const caminable = (x: number, y: number) => '.rdPhp'.includes(celda(x, y));
export const bajoTecho = (x: number, y: number) => '.P'.includes(celda(x, y));

/** Celdas de mar que tocan tierra: ahí rompe la espuma. */
export const ORILLA = new Uint8Array(ANCHO * ALTO);
for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
  if (MAPA[y][x] !== '~') continue;
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = MAPA[y + j]?.[x + i];
    if (c && c !== '~' && c !== 'p') ORILLA[y * ANCHO + x] = 1; // bajo el puente no rompen olas
  }
}

/** Abajo: apareces en el muelle, mirando al faro completo. */
export const INICIO_ISLA = { x: CX, y: CY + 20.5, ang: -Math.PI / 2 };

export const zonaEn = (x: number, y: number) => {
  const c = celda(x, y);
  if (c === '.') return 'Faro · planta baja';
  if (c === 'P') return 'Puerta del faro';
  if (c === 'd') return 'Muelle';
  if (c === 'p') return 'Puente al HackMeThon';
  if (Math.hypot(x - HM.x, y - HM.y) < 10) return 'Isla del HackMeThon';
  return 'Islote';
};

/** Punto a cierta distancia y ángulo del centro del faro. */
export const polar = (r: number, grados: number): [number, number] => [CX + r * Math.cos((grados * Math.PI) / 180), CY + r * Math.sin((grados * Math.PI) / 180)];
const xy = ([x, y]: [number, number]) => ({ x, y });

// ═══════════════════════════════════════════════════════════════════
// Linterna: la sala de vidrio en la punta del faro (nivel de inicio / lobby).
//   l  piso de la linterna   G  vidrio (se ve a través)   g  galería exterior
//   b  barandal (bajo)        x  vacío (abajo se ve el islote)
// ═══════════════════════════════════════════════════════════════════
export const R_LINTERNA = 4.2;   // radio de la sala
export const R_VIDRIO = 4.9;
export const R_GALERIA = 6.3;
export const R_BARANDAL = 6.8;
export const R_LAMPARA = 0.5;    // la lámpara del centro: radio de choque igual a lo que se ve

function generarLinterna(): string[] {
  const filas: string[] = [];
  for (let y = 0; y < ALTO; y++) {
    let f = '';
    for (let x = 0; x < ANCHO; x++) {
      const d = Math.hypot(x + 0.5 - CX, y + 0.5 - CY);
      f += d < R_LINTERNA ? 'l' : d < R_VIDRIO ? 'G' : d < R_GALERIA ? 'g' : d < R_BARANDAL ? 'b' : 'x';
    }
    filas.push(f);
  }
  return filas;
}
export const LINTERNA = generarLinterna();
export const celdaLinterna = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  return xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO ? 'x' : LINTERNA[yi][xi];
};
/** Puerta de vidrio hacia el balcón: el panel que mira al sur (al muelle). */
export const PUERTA_BALCON = Math.PI / 2;
export const ANCHO_PUERTA = 0.16; // medio ancho, en radianes (≈ 0.8 de ancho a cada lado del centro)
const difAng = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export const enPuertaBalcon = (x: number, y: number) => difAng(Math.atan2(y - CY, x - CX), PUERTA_BALCON) < ANCHO_PUERTA;
export const enBalcon = (x: number, y: number) => Math.hypot(x - CX, y - CY) > R_VIDRIO;
/** ¿Cabe un círculo de radio `rad` (el visitante) en (x, y)? Geometría exacta: sin choques con el aire. */
export const caminableLinterna = (x: number, y: number, rad = 0) => {
  const r = Math.hypot(x - CX, y - CY);
  if (r < R_LAMPARA + rad || r > R_BARANDAL - 0.1 - rad) return false;
  if (Math.abs(r - R_VIDRIO) >= 0.08 + rad) return true; // dentro de la sala o en el balcón
  // Cruzando el vidrio: solo por la puerta (franja recta hacia el sur, de 2 × 0.78 de ancho).
  const lateral = Math.abs(x - CX), adelante = y - CY;
  return adelante > 0 && lateral < 0.78 - rad;
};

/** Inicio: en la linterna, mirando al sur: al frente, la puerta de vidrio al balcón y el muelle allá abajo. */
export const INICIO_LINTERNA = { x: CX, y: CY + 2.3, ang: Math.PI / 2 };

/** Objetos con los que se interactúa: llevan a una parte real del sitio. */
export type Nivel = 'linterna' | 'isla';
export type Objeto = {
  id: string; nivel: Nivel; x: number; y: number; etiqueta: string;
  href?: string; externo?: boolean; accion?: 'bajar' | 'subir';
  sprite: 'bitacora' | 'radio' | 'carta' | 'registro' | 'placa' | 'letrero' | 'tablero' | 'escotilla' | 'libro' | 'foto' | 'banderines' | 'pedestal' | 'robot';
  /** Ficha que aparece sobre el objeto al acercarse (título + renglones). */
  info?: { titulo: string; renglones: string[] };
};
export const OBJETOS: Objeto[] = [
  // Linterna (lobby)
  // Recorriendo el círculo desde la puerta del balcón (sur, 90°) en sentido horario:
  { id: 'nosotros-l', nivel: 'linterna', ...xy(polar(3.25, 118)), etiqueta: 'la placa del faro · Quiénes somos', href: '/nosotros', sprite: 'placa' },
  { id: 'mision', nivel: 'linterna', ...xy(polar(3.25, 168)), etiqueta: 'el libro del farero · Comunidad', href: '/comunidad', sprite: 'libro' },
  { id: 'eventos', nivel: 'linterna', ...xy(polar(3.25, 196)), etiqueta: 'la bitácora · Eventos', href: '/eventos', sprite: 'bitacora' },
  { id: 'hackmethon', nivel: 'linterna', ...xy(polar(3.25, 224)), etiqueta: 'la carta náutica · HackMeThon', href: '/hackmethon', sprite: 'carta' },
  { id: 'equipo', nivel: 'linterna', ...xy(polar(3.25, 252)), etiqueta: 'la foto del equipo · Equipo', href: '/equipo', sprite: 'foto' },
  { id: 'comunidad', nivel: 'linterna', ...xy(polar(3.25, 280)), etiqueta: 'la tripulación · Comunidad', href: '/comunidad', sprite: 'tablero' },
  { id: 'aliados', nivel: 'linterna', ...xy(polar(3.25, 308)), etiqueta: 'los banderines · Aliados', href: '/aliados', sprite: 'banderines' },
  { id: 'contacto', nivel: 'linterna', ...xy(polar(3.25, 336)), etiqueta: 'la radio · Contacto', href: '/contacto', sprite: 'radio' },
  { id: 'cuenta', nivel: 'linterna', ...xy(polar(3.25, 24)), etiqueta: 'el registro de visitantes · Tu cuenta', href: '/cuenta', sprite: 'registro' },
  { id: 'instagram-l', nivel: 'linterna', ...xy(polar(3.25, 56)), etiqueta: 'el letrero · Instagram @undefinedcuu', href: 'https://www.instagram.com/undefinedcuu/', externo: true, sprite: 'letrero' },
  { id: 'bajar', nivel: 'linterna', ...xy(polar(2.5, 140)), etiqueta: 'la escotilla · Bajar al islote', accion: 'bajar', sprite: 'escotilla' },
  // Islote
  { id: 'nosotros', nivel: 'isla', x: CX - 1.9, y: CY + 5.4, etiqueta: 'la placa del faro · Quiénes somos', href: '/nosotros', sprite: 'placa' },
  // Isla del HackMeThon: al centro de la plaza, mirando al puente, la escultura del robot de la 2.0.
  {
    id: 'robot', nivel: 'isla', x: HM.x - 1, y: HM.y, sprite: 'robot',
    etiqueta: 'la escultura · La Máquina', href: '/eventos/hackmethon-2#juego',
    info: { titulo: 'La Máquina', renglones: ['Robot InMoov impreso en 3D', 'para el HackMeThon 2.0.', 'Completo y presente en la sala:', 'la máquina que había que operar.'] },
  },
  // Pedestal frente a cada pilar (abre el resumen de la edición).
  {
    id: 'hm2', nivel: 'isla', x: PILARES.hm2.x - 0.85, y: PILARES.hm2.y + 0.5, sprite: 'pedestal',
    etiqueta: 'el pilar de la 2.ª edición · HackMeThon 2.0', href: '/eventos/hackmethon-2',
    info: {
      titulo: 'HackMeThon 2.0',
      renglones: ['The Anatomy of a Machine', '28 nov 2026 · Auditorio MENLO', '107 participantes · 34 equipos', '1.º PHYTONES · 2.º Lostilines', '3.º La Orden del Fénix'],
    },
  },
  { id: 'instagram', nivel: 'isla', x: CX + 0.75, y: CY + 17.5, etiqueta: 'el letrero · Instagram @undefinedcuu', href: 'https://www.instagram.com/undefinedcuu/', externo: true, sprite: 'letrero' },
];

/** Retratos de la tripulación (avatares de la comunidad) en la planta baja. */
export const RETRATOS: [number, number][] = [0, 40, 140, 180, 220, 260, 300, 340].map((g) => polar(2.35, g));

/** Comprobación al cargar: que nada quede dentro de un muro o en el mar. */
for (const o of OBJETOS) {
  const ok = o.nivel === 'isla' ? caminable(o.x, o.y) : celdaLinterna(o.x, o.y) === 'l';
  if (!ok) throw new Error(`Mapa: "${o.id}" quedó fuera de suelo (${o.x.toFixed(1)}, ${o.y.toFixed(1)})`);
}
