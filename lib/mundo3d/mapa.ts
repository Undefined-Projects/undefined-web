/**
 * El faro perdido: un islote en medio del océano, con el faro al centro y un muelle al sur.
 * Al este, cruzando un puente, la isla del HackMeThon con los pilares de cada edición.
 * Al sureste, por un puente que sale del muelle, la isla de la Comunidad con el retrato de cada persona.
 * Al este de la Comunidad, por otro puente, El Barrio: una parcela por persona para construir su casita.
 * El mapa se genera en código (96×72). Cada celda es un carácter:
 *
 *   Suelos (se camina)          Paredes                       No se camina
 *   .  piso del faro (techo)    F  muro exterior del faro     ~  mar (y todo lo que queda fuera del mapa)
 *   r  roca del islote (cielo)  I  muro interior del faro
 *   d  muelle de madera (cielo) V  ventana (vista a la tormenta)
 *   p  puente de madera         R  peñasco
 *   h  plaza de la isla del     E  escalera de caracol (centro)
 *      HackMeThon               H  pilar de una edición del HackMeThon
 *   k  plaza de la isla de la     C  casita de alguien de la comunidad (2×2 celdas; se levanta al cargar)
 *      Comunidad
 *   b  calles y jardines del Barrio
 *                               A  poste del arco de entrada a la isla
 *                               L  muro con los logos de los equipos
 *   P  puerta (se cruza abajo; arriba sigue el muro del faro)
 */
export const ANCHO = 96;
export const ALTO = 72;
export const CX = 24;
export const CY = 24;

/** Radio del islote según el ángulo: una costa irregular, siempre igual. */
const radioIsla = (a: number) => 12.5 + 1.8 * Math.sin(3 * a + 0.4) + 1.1 * Math.sin(5 * a + 1.7) + 0.6 * Math.sin(9 * a);

/** Isla del HackMeThon: al este del faro, con una plaza al centro y un pilar por edición. */
export const HM = { x: 70, y: 24 };
const radioHM = (a: number) => 11.6 + 0.8 * Math.sin(3 * a + 1.1) + 0.5 * Math.sin(5 * a + 0.3);
const R_PLAZA = 9.6;
/** Celdas de los pilares, al fondo de la plaza (este). La 1.ª edición tiene su lugar reservado (se construye cuando lleguen sus datos). */
export const PILARES = { hm2: { x: 78, y: 27 } } as const;
export const LUGAR_HM1 = { x: 78, y: 21 };
/** Arco de entrada (dos postes a los lados del puente) y muro de los equipos (al norte, detrás del podio). */
const ARCO: [number, number][] = [[59, 22], [59, 25]];
export const MURO = { x0: 67, x1: 73, y: 15 };

/** Isla de la Comunidad: al sureste del faro, con un retrato de pie por persona en anillos alrededor del tablero. */
export const COM = { x: 47, y: 53 };
const radioCom = (a: number) => 9.6 + 0.7 * Math.sin(3 * a + 0.6) + 0.4 * Math.sin(7 * a + 2.1);
const R_PLAZA_COM = 8.3;
/** Anillos de retratos: [radio, cuántos caben]. */
const ANILLOS_COM: [number, number][] = [[2.7, 9], [4.3, 15], [5.9, 21], [7.4, 27]];
export const CUPO_COMUNIDAD = ANILLOS_COM.reduce((s, [, n]) => s + n, 0);
/** Dónde va el retrato número i (y hacia dónde mira: al centro). */
export function puestoComunidad(i: number): { x: number; y: number } | null {
  let base = 0;
  for (const [r, n] of ANILLOS_COM) {
    if (i < base + n) {
      const a = ((i - base) / n) * Math.PI * 2 + r * 0.7 - Math.PI / 2;
      return { x: COM.x + Math.cos(a) * r, y: COM.y + Math.sin(a) * r };
    }
    base += n;
  }
  return null;
}

/** El Barrio: parcelas de 2×2 para las casitas, con frente al sur (la calle). */
export const BARRIO = { x: 77, y: 56 };
const radioBarrio = (a: number) => 12.6 + 0.7 * Math.sin(3 * a + 2.2) + 0.4 * Math.sin(5 * a + 0.9);
export type Parcela = { n: number; x: number; y: number };
/** Parcelas (se calculan con el mapa): esquina superior izquierda de cada casita. La 0 es la más cercana al puente. */
export const PARCELAS: Parcela[] = [];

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
        if (hd < R_PLAZA) c = 'h';
        else if (hd < radioHM(Math.atan2(hy, hx))) c = 'r';
        else {
          const kx = x + 0.5 - COM.x, ky = y + 0.5 - COM.y, kd = Math.hypot(kx, ky);
          if (kd < R_PLAZA_COM) c = 'k';
          else if (kd < radioCom(Math.atan2(ky, kx))) c = 'r';
          else {
            const bx = x + 0.5 - BARRIO.x, by = y + 0.5 - BARRIO.y, bd = Math.hypot(bx, by), rb = radioBarrio(Math.atan2(by, bx));
            if (bd < rb - 1.2) c = 'b'; else if (bd < rb) c = 'r';
          }
        }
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
  // Puente del muelle a la isla de la Comunidad (sale hacia el este, cerca de la punta del muelle).
  for (const y of [CY + 19, CY + 20]) for (let x = CX + 1; x < COM.x && filas[y][x] === '~'; x++) filas[y][x] = 'p'; // hasta tocar la isla
  // Puente de la Comunidad al Barrio (hacia el este).
  for (const y of [BARRIO.y - 2, BARRIO.y - 1]) for (let x = COM.x + 5; x < BARRIO.x && filas[y][x] !== 'b'; x++) if (filas[y][x] === '~' || filas[y][x] === 'r') filas[y][x] = 'p';
  // Parcelas: casita de 2×2 con un jardín de 1 fila al frente; filas separadas por calles. La calle del puente queda libre.
  const cand: Parcela[] = [];
  for (let y0 = BARRIO.y - 12; y0 <= BARRIO.y + 10; y0 += 4) for (let x0 = BARRIO.x - 12; x0 <= BARRIO.x + 11; x0 += 3) {
    const celdas: [number, number][] = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) celdas.push([x0 + i, y0 + j]); // casita 2×2, jardín al frente, calle y un pasillo al lado
    if (y0 <= BARRIO.y - 1 && y0 + 3 >= BARRIO.y - 2) continue; // no tapar la calle que llega del puente
    if (celdas.every(([cx, cy]) => filas[cy]?.[cx] === 'b')) cand.push({ n: 0, x: x0, y: y0 });
  }
  cand.sort((a, b) => Math.hypot(a.x - (BARRIO.x - 12), a.y - BARRIO.y) - Math.hypot(b.x - (BARRIO.x - 12), b.y - BARRIO.y));
  cand.forEach((p, i) => PARCELAS.push({ ...p, n: i }));
  // Pilares de las ediciones.
  for (const { x, y } of Object.values(PILARES)) filas[y][x] = 'H';
  for (const [x, y] of ARCO) filas[y][x] = 'A';
  for (let x = MURO.x0; x <= MURO.x1; x++) filas[MURO.y][x] = 'L';
  // Peñascos repartidos por la costa.
  for (const [x, y] of [[13, 17], [33, 14], [36, 27], [12, 29], [18, 35], [31, 34], [26, 11]] as const) if (filas[y][x] === 'r') filas[y][x] = 'R';
  return filas.map((f) => f.join(''));
}

export const MAPA = generar();

/**
 * Levanta las casitas en sus parcelas (las celdas pasan de jardín 'b' a casa 'C') y quita las que ya no están.
 * Devuelve, por celda, a qué parcela y qué esquina pertenece. Se llama al cargar el 3D World con las casas de la base.
 */
export function levantarCasas(ocupadas: number[]): Map<number, { parcela: number; i: number; j: number }> {
  const celdas = new Map<number, { parcela: number; i: number; j: number }>();
  const set = new Set(ocupadas);
  for (const p of PARCELAS) for (let j = 0; j < 2; j++) {
    const fila = MAPA[p.y + j].split('');
    for (let i = 0; i < 2; i++) {
      fila[p.x + i] = set.has(p.n) ? 'C' : 'b';
      if (set.has(p.n)) celdas.set((p.y + j) * ANCHO + p.x + i, { parcela: p.n, i, j });
    }
    MAPA[p.y + j] = fila.join('');
  }
  return celdas;
}

export const celda = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO) return '~';
  return MAPA[yi][xi];
};
export const ES_PARED = new Set(['F', 'I', 'V', 'R', 'E', 'H', 'A', 'L', 'C']);
export const esPared = (x: number, y: number) => ES_PARED.has(celda(x, y));
export const caminable = (x: number, y: number) => '.rdPhpkb'.includes(celda(x, y));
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
  if (c === 'p') return y > CY + 8 ? 'Puente a la Comunidad' : 'Puente al HackMeThon';
  if (Math.hypot(x - COM.x, y - COM.y) < 11) return 'Isla de la Comunidad';
  if (Math.hypot(x - BARRIO.x, y - BARRIO.y) < 14) return 'El Barrio';
  if (Math.hypot(x - HM.x, y - HM.y) < 13) return 'Isla del HackMeThon';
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

/** Isla del HackMeThon: dónde va la escultura del robot (al centro, un poco hacia la entrada). */
export const ROBOT = { x: HM.x - 1.5, y: HM.y };
/** El recorrido del HackMeThon 2.0 (una consola por parte del cuerpo): [parte, fase, concepto, en qué consistía]. */
const RECORRIDO: [string, string, string, string][] = [
  ['Pierna izquierda', 'La Maraña', 'Secuencias y ciclos', 'Un homenaje a Karel the Robot: mandar un brote a cruzar un laberinto dictándole cada paso.'],
  ['Pierna derecha', 'El Reflejo', 'Condicionales', 'Reescribir los filtros de la membrana inmune para que pasen las esporas del equipo y caigan los anticuerpos.'],
  ['Brazo izquierdo', 'Núcleo Modular', 'Funciones', 'Funciones que se llaman entre sí: colapsar los subsistemas sin quemar el fusible.'],
  ['Brazo derecho', 'La Mano', 'Listas y tipos de datos', 'La mano es una lista de listas: ordenar cada dedo según su tipo de dato.'],
  ['Torso', 'Bóveda de Credenciales', 'Bases de datos', 'Miles de registros y uno solo cumple el encargo: contar antes de buscar y unir tablas.'],
  ['Cabeza', 'Puente de Lanzamiento', 'APIs', 'La final, con cuenta atrás: hablarle a la API correcta para cancelar el lanzamiento.'],
  ['Corazón', 'La Espesura', 'Ciclos que deciden', 'El bonus: un laberinto que solo se cruza con un ciclo que decide en cada paso.'],
];

/** Objetos con los que se interactúa: llevan a una parte real del sitio. */
export type Nivel = 'linterna' | 'isla';
export type Objeto = {
  id: string; nivel: Nivel; x: number; y: number; etiqueta: string;
  href?: string; externo?: boolean; accion?: 'bajar' | 'subir';
  sprite: 'bitacora' | 'radio' | 'carta' | 'registro' | 'placa' | 'letrero' | 'tablero' | 'escotilla' | 'libro' | 'foto' | 'banderines' | 'pedestal' | 'robot' | 'hm';
  /** Ficha que aparece sobre el objeto al acercarse (título + renglones; los largos se parten solos). */
  info?: { titulo: string; renglones: string[] };
  /** Para sprite 'hm': qué dibujo de lib/mundo3d/isla-hm.ts usa, su alto en unidades del mundo, radio de choque y a qué distancia se ve su letrero. */
  dibujo?: string; alto?: number; solido?: number; lejos?: number;
  /** Cuánto flota sobre el piso (el letrero del arco). */
  elev?: number;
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
  // ═══ Isla del HackMeThon ═══ (todo sale del resumen del HackMeThon 2.0: /eventos/hackmethon-2)
  // Al centro, la escultura del robot; alrededor, las 7 consolas del recorrido por el cuerpo de la máquina.
  {
    id: 'robot', nivel: 'isla', x: ROBOT.x, y: ROBOT.y, sprite: 'robot', lejos: 18,
    etiqueta: 'la escultura · La Máquina', href: '/eventos/hackmethon-2#juego',
    info: { titulo: 'La Máquina', renglones: ['Robot InMoov impreso en 3D para el HackMeThon 2.0.', 'Completo y presente en la sala: la máquina que había que operar.'] },
  },
  ...RECORRIDO.map(([parte, fase, concepto, texto], i): Objeto => {
    const a = ((135 - i * 45) * Math.PI) / 180;
    return {
      id: `fase-${i + 1}`, nivel: 'isla', x: ROBOT.x + Math.cos(a) * 3.3, y: ROBOT.y + Math.sin(a) * 3.3, sprite: 'hm', dibujo: `consola-${i + 1}`, alto: 1.15, solido: 0.3, lejos: 6,
      etiqueta: `la consola ${i + 1} · ${fase}`, href: '/eventos/hackmethon-2#juego',
      info: { titulo: `${i + 1} · ${fase}`, renglones: [`${parte} · ${concepto}`, texto] },
    };
  }),
  // Al norte: el podio con los logos de los ganadores, las menciones y el muro con los 39 equipos.
  {
    id: 'podio', nivel: 'isla', x: HM.x, y: MURO.y + 2.6, sprite: 'hm', dibujo: 'podio', alto: 1.5, solido: 0.7, lejos: 12,
    etiqueta: 'el podio · Ganadores', href: '/eventos/hackmethon-2#podio',
    info: { titulo: 'El podio', renglones: ['1.º PHYTONES · $3,000 y entradas al AIM', '2.º Lostilines · $2,000 y entradas al AIM', '3.º La Orden del Fénix · $1,000'] },
  },
  ...(['KASAMA', 'Iced Teas'] as const).map((eq, i): Objeto => ({
    id: `mencion-${i}`, nivel: 'isla', x: HM.x + (i ? 3.1 : -3.1), y: MURO.y + 2.9, sprite: 'hm', dibujo: `mencion-${eq}`, alto: 1.05, solido: 0.25, lejos: 7,
    etiqueta: `la placa · ${eq}`, href: '/eventos/hackmethon-2#podio',
    info: { titulo: 'Mención honorífica', renglones: [eq] },
  })),
  {
    id: 'muro', nivel: 'isla', x: HM.x + 4.6, y: MURO.y + 1.1, sprite: 'placa', lejos: 7,
    etiqueta: 'el muro · Los equipos', href: '/eventos/hackmethon-2#equipos',
    info: { titulo: 'Los 39 equipos', renglones: ['Cada equipo con su logo de pixeles de 16×16.', '107 participantes en el Auditorio MENLO.'] },
  },
  // Al sur: el Chihuacornio dorado (BYPASS e Instagram), la carrera del proyector y los aliados.
  {
    id: 'chihuacornio', nivel: 'isla', x: HM.x + 1, y: HM.y + 7, sprite: 'hm', dibujo: 'chihuacornio', alto: 1.3, solido: 0.4, lejos: 12,
    etiqueta: 'la estatua · Chihuacornio dorado', href: '/eventos/hackmethon-2#podio',
    info: { titulo: 'El Chihuacornio dorado', renglones: ['Premio especial para el campeón de la final de BYPASS', 'y para Hackirby\'s, por el concurso de Instagram.'] },
  },
  {
    id: 'carrera', nivel: 'isla', x: HM.x + 4.5, y: HM.y + 5.8, sprite: 'hm', dibujo: 'carrera', alto: 1.6, solido: 0.45, lejos: 10,
    etiqueta: 'el proyector · La carrera', href: '/eventos/hackmethon-2#juego',
    info: { titulo: 'La carrera', renglones: ['En el proyector, cada equipo era un caballo en una pista de feria que avanzaba con cada fase, con su logo y el cronómetro en vivo.'] },
  },
  {
    id: 'aliados-hm', nivel: 'isla', x: HM.x - 3.5, y: HM.y + 7.6, sprite: 'banderines', lejos: 7,
    etiqueta: 'los banderines · Aliados', href: '/eventos/hackmethon-2#aliados',
    info: { titulo: 'Aliados', renglones: ['Organizan Startup Chihuahua y Undefined.', 'Con el apoyo de Gobierno del Estado, Municipio de Chihuahua, CENALTEC, ENCES, Talento Chihuahua, desec., Parque Tecnológico Orión · Tec de Monterrey y AKARI.'] },
  },
  // Al oeste, junto a la entrada: la mesa de los tres puestos, el cartel, la bitácora de la noche y la encuesta.
  {
    id: 'mesa', nivel: 'isla', x: HM.x - 5.5, y: HM.y + 4.8, sprite: 'hm', dibujo: 'mesa', alto: 0.95, solido: 0.55, lejos: 8,
    etiqueta: 'la mesa · Los tres puestos', href: '/eventos/hackmethon-2#juego',
    info: { titulo: 'Los tres puestos', renglones: ['Nadie veía el reto completo: la única forma de avanzar era hablarse.', 'Terminal (el nervio): escribe, pero no ve nada.', 'Pantalla (el ojo): ve las cámaras, sin números.', 'Datos (la memoria): tablas y manual, sin la escena.'] },
  },
  {
    id: 'cartel', nivel: 'isla', x: HM.x - 6.4, y: HM.y - 3.4, sprite: 'hm', dibujo: 'cartel', alto: 1.5, solido: 0.45, lejos: 10,
    etiqueta: 'el cartel · Galería', href: '/eventos/hackmethon-2#galeria',
    info: { titulo: 'The Anatomy of a Machine', renglones: ['Sábado 28 de noviembre de 2026, 4:00 a 10:00 pm.', 'Auditorio MENLO, Tec de Monterrey Campus Chihuahua.', '159 fotos en la galería.'] },
  },
  {
    id: 'bitacora-hm', nivel: 'isla', x: HM.x - 8.2, y: HM.y - 2.4, sprite: 'bitacora', lejos: 7,
    etiqueta: 'la bitácora · Así fue la noche', href: '/eventos/hackmethon-2#cronica',
    info: { titulo: 'Así fue la noche', renglones: ['4:00 Registro · 4:30 Autoridades', '5:00 Juego: se abren las dos primeras fases', '7:00 Break y final de BYPASS', '7:30 Se abren las fases restantes', '9:30 Premiación y cierre'] },
  },
  {
    id: 'encuesta', nivel: 'isla', x: HM.x - 8.2, y: HM.y + 2.6, sprite: 'hm', dibujo: 'encuesta', alto: 1.0, solido: 0.25, lejos: 7,
    etiqueta: 'el buzón · Lo que dijeron', href: '/eventos/hackmethon-2#encuesta',
    info: { titulo: 'Lo que dijeron', renglones: ['4.76 / 5 de calificación general.', '25 de 25 volverían a otra edición.', 'Lo favorito: el juego (48 %).'] },
  },
  // Al este, junto a los pilares: el break y las luces del Arduino en las cuatro esquinas de la plaza.
  {
    id: 'break', nivel: 'isla', x: HM.x + 5.6, y: HM.y - 4.2, sprite: 'hm', dibujo: 'break', alto: 0.75, solido: 0.5, lejos: 7,
    etiqueta: 'la mesa · El break', href: '/eventos/hackmethon-2#cronica',
    info: { titulo: 'El break', renglones: ['A las 7:00 pm: pizza y sushi, mientras se jugaba la final de BYPASS.'] },
  },
  ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy], i): Objeto => ({
    id: `luz-${i}`, nivel: 'isla', x: HM.x + sx * 6.6, y: HM.y + sy * 6.6 + (sy > 0 ? 0 : 0.6), sprite: 'hm', dibujo: 'luz', alto: 1.9, solido: 0.15, lejos: i ? 0 : 6,
    etiqueta: 'la lámpara · Las luces', href: '/eventos/hackmethon-2#juego',
    info: i ? undefined : { titulo: 'Las luces', renglones: ['Un Arduino con emisores infrarrojos cambiaba las luces de la sala según lo que pasaba en el juego.'] },
  })),
  // La entrada: el letrero del arco, colgado entre los dos postes.
  { id: 'arco', nivel: 'isla', x: 59.5, y: 24, sprite: 'hm', dibujo: 'arco', alto: 0.62, elev: 1.85, solido: 0, lejos: 0, etiqueta: 'el arco · HackMeThon 2.0', href: '/eventos/hackmethon-2' },
  // Pedestal frente a cada pilar (abre el resumen de la edición).
  {
    id: 'hm2', nivel: 'isla', x: PILARES.hm2.x - 0.85, y: PILARES.hm2.y + 0.5, sprite: 'pedestal', lejos: 18,
    etiqueta: 'el pilar de la 2.ª edición · HackMeThon 2.0', href: '/eventos/hackmethon-2',
    info: {
      titulo: 'HackMeThon 2.0',
      renglones: ['The Anatomy of a Machine', '28 nov 2026 · Auditorio MENLO', '107 participantes · 34 equipos', '1.º PHYTONES · 2.º Lostilines', '3.º La Orden del Fénix'],
    },
  },
  // ═══ El Barrio ═══ (las casitas se levantan con los datos de la tabla casas)
  {
    id: 'barrio', nivel: 'isla', x: BARRIO.x - 11.5, y: BARRIO.y - 3.2, sprite: 'registro', lejos: 10,
    etiqueta: 'el registro · El Barrio', href: '/cuenta#casa',
    info: { titulo: 'El Barrio', renglones: ['Cada persona de la comunidad tiene aquí su parcela.', 'Entra a tu cuenta y construye tu casita.'] },
  },
  // ═══ Isla de la Comunidad ═══ (los retratos de cada persona se agregan en Mundo3D, con los perfiles públicos)
  {
    id: 'comunidad-isla', nivel: 'isla', x: COM.x, y: COM.y, sprite: 'tablero', lejos: 14, solido: 0.35,
    etiqueta: 'el tablero · Comunidad', href: '/comunidad',
    info: { titulo: 'La Comunidad', renglones: ['Cada retrato es alguien de Undefined, con su avatar de pixeles.', 'Acércate a uno para ver su perfil.'] },
  },
  {
    id: 'registro-isla', nivel: 'isla', x: COM.x - 4.4, y: CY + 22.6, sprite: 'registro', lejos: 9,
    etiqueta: 'el registro · Crea tu cuenta', href: '/registro?next=/3d',
    info: { titulo: 'Forma parte', renglones: ['Crea tu cuenta, diseña tu avatar de pixeles', 'y tu retrato aparecerá en esta isla.'] },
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
