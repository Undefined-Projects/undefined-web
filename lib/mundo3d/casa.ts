/**
 * Las casitas del Barrio (Undefined 3D World): el diseño que guarda cada persona y sus texturas de pixel art.
 *
 * Una casita ocupa 2×2 celdas y tiene de 1 a 3 pisos. Cada cara del muro es una textura de 64 px de ancho y
 * 64 px por piso + el techo, así que el motor la estira de forma uniforme a toda la altura (piso = 1 unidad).
 * Los pixeles transparentes (alfa 0) se saltan: así se recorta el techo (dos aguas, pirámide, bóveda…) o el barandal de la azotea.
 *
 * Cada lado de la casa son dos mitades (una por celda), nombradas como las ve quien está parado enfrente:
 *   fi/fd frente (sur) · ai/ad atrás (norte) · oi/od costado oeste · ei/ed costado este  (i = izquierda, d = derecha).
 *
 * El 3D World dibuja la franja del techo vertical (es un raycaster). La vista 3D del editor la inclina hacia adentro
 * para formar el techo de verdad; con `para3d` las franjas que se inclinan salen completas (la forma la da la geometría)
 * y la chimenea, la antena y la bandera no se pintan (el editor las pone como objetos).
 * Sin dependencias del navegador: lo usan el motor 3D y el editor de /cuenta/casita.
 */
import { PALETA } from '@/lib/avatar';

export const T = 64;
export type Tex = Uint32Array;

export type DisenoCasa = {
  pisos: number; techoEstilo: number; material: number;
  pared: number; techo: number; puerta: number; marco: number;
  ventana: number; balcon: boolean; toldo: boolean; neon: boolean; luz: boolean;
  // v2: si faltan en un diseño viejo, toman el valor inicial.
  puertaEstilo: number; paredBaja: number; neonColor: number;
  persianas: boolean; macetas: boolean; enredadera: boolean; chimenea: boolean; placa: boolean; porche: boolean; cerca: boolean;
  // v3
  cercaEstilo: number; paneles: boolean; antena: boolean; bandera: boolean; guirnalda: boolean;
  // v4: jardín libre, mural, suelo y Navidad.
  /** Adornos del jardín: [qué (índice de ADORNOS), columna, fila] en la cuadrícula de HUECOS. */
  objetos: [number, number, number][];
  /** Mural de pixel art 16×16 (mismo formato que los avatares) o null. */
  mural: string | null; muralLugar: number; suelo: number;
  lucesNavidad: boolean; corona: boolean; nieve: boolean;
};
export const COLORES_CASA = [
  ['#e8e0d0', 'Hueso'], ['#fa39ba', 'Rosa'], ['#4f86ee', 'Azul'], ['#3ddc97', 'Verde'],
  ['#ffcf6e', 'Ámbar'], ['#b5523b', 'Ladrillo'], ['#a32198', 'Violeta'], ['#5a4f6a', 'Piedra'],
  ['#1f1a2a', 'Carbón'], ['#7fd3e6', 'Cielo'], ['#f4a261', 'Durazno'], ['#ffffff', 'Blanco'],
  ['#2a9d8f', 'Turquesa'], ['#e63946', 'Rojo'], ['#6a2f9a', 'Morado'], ['#8d5524', 'Café'],
  ['#c9c3b6', 'Arena'], ['#264653', 'Petróleo'], ['#ff8db4', 'Chicle'], ['#ffd166', 'Canario'],
] as const;
/** paredBaja = IGUAL: la planta baja va del mismo color que la pared. */
export const IGUAL = COLORES_CASA.length;
export const PISOS = ['1 piso', '2 pisos', '3 pisos'] as const;
export const TECHOS = ['Mansarda', 'Dos aguas', 'Azotea', 'Una agua', 'Pirámide', 'Bóveda'] as const;
export const MATERIALES = ['Tablas', 'Ladrillo', 'Piedra', 'Liso', 'Adobe', 'Cantera', 'Tejamanil', 'Lámina', 'Azulejo', 'Concreto'] as const;
export const VENTANAS = ['Cuadrada', 'Redonda', 'Doble', 'Arco', 'Alta', 'Vitral'] as const;
export const PUERTAS = ['Tableros', 'Lisa', 'Con vidrio', 'Arco', 'Doble', 'Redonda'] as const;
export const CERCAS = ['Madera', 'Reja', 'Seto'] as const;
export const SUELOS = ['Pasto', 'Grava', 'Lajas', 'Nieve', 'Flores silvestres', 'Tierra'] as const;
export const LUGARES_MURAL = ['Frente', 'Costados', 'Atrás'] as const;
/**
 * Adornos del jardín. ⚠️ No cambies el orden: los diseños guardados apuntan a estos índices.
 * `grupo` ordena el catálogo del editor.
 */
export const ADORNOS = [
  ['Flores', 'plantas'], ['Arbusto', 'plantas'], ['Farol', 'cosas'], ['Árbol', 'plantas'], ['Cactus', 'plantas'], ['Nopal', 'plantas'],
  ['Palmera', 'plantas'], ['Girasoles', 'plantas'], ['Pino', 'plantas'],
  ['Banca', 'cosas'], ['Bicicleta', 'cosas'], ['Fogata', 'cosas'], ['Perrito', 'cosas'], ['Gato', 'cosas'], ['Arcade', 'cosas'],
  ['Robot', 'cosas'], ['Telescopio', 'cosas'], ['Moto', 'cosas'],
  ['Árbol de Navidad', 'navidad'], ['Nochebuenas', 'navidad'], ['Piñata', 'navidad'], ['Nacimiento', 'navidad'],
  ['Muñeco de nieve', 'navidad'], ['Regalos', 'navidad'], ['Farolitos', 'navidad'],
  ['Fuente', 'cosas'], ['Huerto', 'plantas'], ['Columpio', 'cosas'],
] as const;
export const MAX_OBJETOS = 10;
/**
 * Lugares del jardín donde va un adorno, en medias celdas desde la esquina de la parcela (3×4 celdas):
 * al frente (filas 4–5, todo lo ancho) y el pasillo del costado (columnas 4–5). La casita ocupa columnas 0–3, filas 0–3;
 * el buzón está en (0, 5).
 */
export const HUECOS: [number, number][] = [
  ...[0, 1, 2, 3].flatMap((f) => [[4, f], [5, f]] as [number, number][]),
  ...[4, 5].flatMap((f) => [0, 1, 2, 3, 4, 5].filter((c) => !(c === 0 && f === 5)).map((c) => [c, f] as [number, number])),
];
const esHueco = (c: number, f: number) => HUECOS.some(([a, b]) => a === c && b === f);
/** Centro de un hueco, en celdas desde la esquina de la parcela. */
export const posHueco = (c: number, f: number) => ({ x: (c + 0.5) / 2, y: (f + 0.5) / 2 });
export const DISENO_INICIAL: DisenoCasa = {
  pisos: 1, techoEstilo: 1, material: 0, pared: 0, techo: 5, puerta: 2, marco: 8,
  ventana: 0, balcon: false, toldo: true, neon: false, luz: true,
  puertaEstilo: 0, paredBaja: IGUAL, neonColor: 1,
  persianas: false, macetas: false, enredadera: false, chimenea: false, placa: true, porche: false, cerca: false,
  cercaEstilo: 0, paneles: false, antena: false, bandera: false, guirnalda: false,
  objetos: [[0, 3, 4]], mural: null, muralLugar: 0, suelo: 0, lucesNavidad: false, corona: false, nieve: false,
};
const NC = COLORES_CASA.length - 1;
/** Rango de cada campo numérico (se valida igual en guardar_casa, en la base). */
export const RANGOS = {
  pisos: [1, 3], techoEstilo: [0, TECHOS.length - 1], material: [0, MATERIALES.length - 1], pared: [0, NC], techo: [0, NC], puerta: [0, NC], marco: [0, NC],
  ventana: [0, VENTANAS.length - 1], puertaEstilo: [0, PUERTAS.length - 1], paredBaja: [0, IGUAL], neonColor: [0, NC],
  cercaEstilo: [0, CERCAS.length - 1], muralLugar: [0, LUGARES_MURAL.length - 1], suelo: [0, SUELOS.length - 1],
} as const;
export const BOOLEANOS = ['balcon', 'toldo', 'neon', 'luz', 'persianas', 'macetas', 'enredadera', 'chimenea', 'placa', 'porche', 'cerca', 'paneles', 'antena', 'bandera', 'guirnalda',
  'lucesNavidad', 'corona', 'nieve'] as const;

/** Adornos válidos: hasta MAX_OBJETOS, en huecos distintos. */
export function leerObjetos(v: unknown): [number, number, number][] {
  if (!Array.isArray(v)) return [];
  const out: [number, number, number][] = [], usados = new Set<string>();
  for (const o of v) {
    if (!Array.isArray(o) || o.length !== 3 || !o.every(Number.isInteger)) continue;
    const [k, c, f] = o as number[];
    if (k < 0 || k >= ADORNOS.length || !esHueco(c, f) || usados.has(`${c},${f}`)) continue;
    usados.add(`${c},${f}`); out.push([k, c, f]);
    if (out.length === MAX_OBJETOS) break;
  }
  return out;
}
/** Diseños de antes del jardín libre: una planta (jardin 1–9) y una decoración (1–9) en lugares fijos. */
function objetosViejos(o: Record<string, unknown>): [number, number, number][] | null {
  const j = o.jardin, d = o.decoracion;
  if (!Number.isInteger(j) && !Number.isInteger(d)) return null;
  const out: [number, number, number][] = [];
  if (Number.isInteger(j) && (j as number) >= 1 && (j as number) <= 9) out.push([(j as number) - 1, 3, 4]);
  if (Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 9) out.push([(d as number) + 8, 5, 4]);
  return out;
}

/** Lee un diseño guardado sin confiar en su forma (valores fuera de rango vuelven al inicial). */
export function leerDiseno(v: unknown): DisenoCasa {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const d = { ...DISENO_INICIAL } as unknown as Record<string, number | boolean>;
  for (const [k, [a, b]] of Object.entries(RANGOS)) { const x = o[k]; if (Number.isInteger(x) && (x as number) >= a && (x as number) <= b) d[k] = x as number; }
  for (const k of BOOLEANOS) if (typeof o[k] === 'boolean') d[k] = o[k] as boolean;
  const r = d as unknown as DisenoCasa;
  r.objetos = Array.isArray(o.objetos) ? leerObjetos(o.objetos) : objetosViejos(o) ?? DISENO_INICIAL.objetos;
  r.mural = typeof o.mural === 'string' && /^[0-9a-f]{256}$/.test(o.mural) && /[1-9a-f]/.test(o.mural) ? o.mural : null;
  return r;
}

/** Un diseño al azar (para "Sorpréndeme"). */
export function disenoAleatorio(r: () => number = Math.random): DisenoCasa {
  const d = { ...DISENO_INICIAL } as unknown as Record<string, number | boolean>;
  for (const [k, [a, b]] of Object.entries(RANGOS)) d[k] = a + Math.floor(r() * (b - a + 1));
  for (const k of BOOLEANOS) d[k] = r() < (k === 'luz' || k === 'placa' ? 0.8 : k === 'lucesNavidad' || k === 'corona' || k === 'nieve' ? 0.15 : 0.35);
  if (r() < 0.5) d.paredBaja = IGUAL;
  if (r() < 0.6) d.suelo = 0;
  const x = d as unknown as DisenoCasa, libres = [...HUECOS].sort(() => r() - 0.5);
  x.objetos = libres.slice(0, 2 + Math.floor(r() * 4)).map(([c, f]) => [Math.floor(r() * ADORNOS.length), c, f]);
  x.mural = null;
  return x;
}

// ── Pintura ────────────────────────────────────────────────────────
const rgba = (r: number, g: number, b: number, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const hex = (h: string) => rgba(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const mult = (c: number, f: number) => rgba(Math.min(255, (c & 255) * f), Math.min(255, ((c >>> 8) & 255) * f), Math.min(255, ((c >>> 16) & 255) * f), c >>> 24);
const col = (i: number) => hex(COLORES_CASA[Math.min(NC, Math.max(0, i))][0]);
const NEGRO = 0xff1a1212 >>> 0;
/** Pixel que brilla de noche (ventanas encendidas, neón, foquitos): alfa 254. El World lo dibuja normal; la vista 3D lo ilumina. */
export const LUZ = (c: number) => ((c & 0x00ffffff) | 0xfe000000) >>> 0;
export const esLuz = (c: number) => c >>> 24 === 0xfe;
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function lienzo(h: number, w = T) {
  const t = new Uint32Array(w * h);
  const px = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < w && y < h) t[(y | 0) * w + (x | 0)] = c; };
  const rect = (x: number, y: number, ww: number, hh: number, c: number) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) px(i, j, c); };
  return { t, h, w, px, rect };
}
type L = ReturnType<typeof lienzo>;

export type IdCara = 'fi' | 'fd' | 'ai' | 'ad' | 'oi' | 'od' | 'ei' | 'ed';
export const CARAS: IdCara[] = ['fi', 'fd', 'ai', 'ad', 'oi', 'od', 'ei', 'ed'];
const lado = (c: IdCara) => c[0] as 'f' | 'a' | 'o' | 'e';
const derecha = (c: IdCara) => c[1] === 'd';

/** Alto del techo en pixeles (y en unidades: /64), por estilo. */
const ALTOS_TECHO = [26, 44, 20, 36, 40, 40];
export const alturaTecho = (d: DisenoCasa) => ALTOS_TECHO[d.techoEstilo] ?? 26;
/** Alto total de la casita en unidades del mundo. */
export const alturaCasa = (d: DisenoCasa) => d.pisos + alturaTecho(d) / T;

/**
 * En la vista 3D, cuánto se mete la franja del techo de cada lado al subir (0 = vertical, 1 = hasta el centro),
 * con su curva (t de 0 en el alero a 1 arriba). Devuelve null si ese lado queda vertical.
 */
export function inclinacion(d: DisenoCasa, l: 'f' | 'a' | 'o' | 'e'): ((t: number) => number) | null {
  const frente = l === 'f' || l === 'a';
  switch (d.techoEstilo) {
    case 0: return (t) => 0.35 * t; // mansarda: todos los lados, hasta una tapa plana
    case 1: return frente ? null : (t) => t; // dos aguas: los costados suben a la cumbrera
    case 4: return (t) => t; // pirámide
    case 5: return frente ? null : (t) => 1 - Math.sqrt(Math.max(0, 1 - t * t)); // bóveda
    default: return null; // azotea y una agua: franjas verticales
  }
}

/** Fracción visible (0–1) de la franja del techo en la columna u (0–1) de una cara, desde el alero. */
function perfil(d: DisenoCasa, c: IdCara, u: number, para3d: boolean): number {
  const l = lado(c), s = (derecha(c) ? 1 : 0) + u; // 0–2 a lo ancho del lado, como lo ve quien está enfrente
  if (para3d && inclinacion(d, l)) return 1; // la forma la da la geometría
  const frente = l === 'f' || l === 'a';
  switch (d.techoEstilo) {
    case 1: return frente ? 1 - Math.abs(s - 1) : 1;
    case 3: { // una agua: sube de oeste a este
      if (l === 'o') return 0;
      if (l === 'e') return 1;
      const x = l === 'f' ? s : 2 - s; // coordenada este
      return x / 2;
    }
    case 4: return 1 - Math.abs(s - 1);
    case 5: return frente ? Math.sqrt(Math.max(0, 1 - (s - 1) ** 2)) : 1;
    default: return 1;
  }
}

/** Material del muro en un tramo de alto `alto` que empieza en y0. */
function material(L: L, d: DisenoCasa, y0: number, semilla: number, baja = false, alto = T) {
  const c = col(baja && d.paredBaja < IGUAL ? d.paredBaja : d.pared), r = rnd(semilla), y1 = y0 + alto;
  L.rect(0, y0, T, alto, c);
  const lineaH = (y: number, cc: number) => { if (y >= y0 && y < y1) L.rect(0, y, T, 1, cc); };
  const rectC = (x: number, y: number, w: number, h: number, cc: number) => { for (let j = Math.max(y, y0); j < Math.min(y + h, y1); j++) for (let i = x; i < x + w; i++) L.px(i, j, cc); };
  switch (d.material) {
    case 0: for (let y = y0 + 5; y < y1; y += 6) lineaH(y, mult(c, 0.8)); break; // tablas
    case 1: for (let f = 0; f * 6 < alto; f++) { // ladrillo
      const y = y0 + f * 6; lineaH(y, mult(c, 0.7));
      for (let x = (f % 2) * 6; x < T; x += 12) rectC(x, y, 1, 6, mult(c, 0.7));
    } break;
    case 2: for (let k = 0; k < (22 * alto) / T; k++) { // piedra
      const x = (r() * 58) | 0, y = y0 + ((r() * (alto - 6)) | 0), w = 6 + ((r() * 8) | 0), h = 4 + ((r() * 5) | 0);
      rectC(x, y, w, h, mult(c, 0.86 + r() * 0.2)); rectC(x, y + h, w, 1, mult(c, 0.62));
    } break;
    case 4: for (let f = 0; f * 9 < alto; f++) { // adobe: bloques grandes con junta suave y manchas
      const y = y0 + f * 9; lineaH(y, mult(c, 0.82));
      for (let x = (f % 2) * 10 + 2; x < T; x += 20) rectC(x, y, 1, 9, mult(c, 0.82));
      for (let k = 0; k < 10; k++) rectC((r() * T) | 0, y + 1 + ((r() * 7) | 0), 2, 1, mult(c, 0.9 + r() * 0.15));
    } break;
    case 5: for (let f = 0; f * 13 < alto; f++) { // cantera: sillares grandes con junta clara y labrado
      const y = y0 + f * 13; lineaH(y, mult(c, 1.18));
      for (let x = (f % 2) * 11; x < T; x += 22) rectC(x, y, 1, 13, mult(c, 1.18));
      for (let x = 0; x < T; x += 3) rectC(x, y + 3 + (x % 7), 1, 1, mult(c, 0.88));
    } break;
    case 6: for (let f = 0; f * 6 < alto; f++) { // tejamanil: escamas
      const y = y0 + f * 6;
      for (let x = (f % 2) * 3; x < T; x += 6) { rectC(x, y + 4, 6, 1, mult(c, 0.72)); rectC(x, y + 5, 1, 1, mult(c, 0.6)); rectC(x + 1, y, 1, 4, mult(c, 0.88)); }
    } break;
    case 7: for (let x = 0; x < T; x++) { // lámina acanalada con remaches
      const f = [1.12, 1, 0.82, 0.92][x % 4]; rectC(x, y0, 1, alto, mult(c, f));
      if (x % 8 === 2) for (let y = y0 + 6; y < y1; y += 21) rectC(x, y, 1, 1, mult(c, 0.55));
    } break;
    case 8: { // azulejo de talavera: fondo claro, motivo del color elegido
      const fondo = hex('#f3ead8'), borde = mult(fondo, 0.86), oscuro = mult(c, 0.7);
      rectC(0, y0, T, alto, fondo);
      for (let ty = 0; ty * 8 < alto; ty++) for (let tx = 0; tx < 8; tx++) {
        const x = tx * 8, y = y0 + ty * 8;
        rectC(x, y, 8, 1, borde); rectC(x, y, 1, 8, borde);
        rectC(x + 3, y + 2, 2, 4, c); rectC(x + 2, y + 3, 4, 2, c); rectC(x + 3, y + 3, 2, 2, oscuro);
        for (const [a, b] of [[1, 1], [6, 1], [1, 6], [6, 6]] as const) rectC(x + a, y + b, 1, 1, c);
      }
    } break;
    case 9: { // concreto: paneles de cimbra con agujeros de amarre
      for (let k = 0; k < (90 * alto) / T; k++) L.px((r() * T) | 0, y0 + ((r() * alto) | 0), mult(c, 0.9 + r() * 0.1));
      for (let y = y0 + 15; y < y1; y += 16) lineaH(y, mult(c, 0.78));
      for (let x = 31; x < T; x += 32) rectC(x, y0, 1, alto, mult(c, 0.78));
      for (let y = y0 + 4; y < y1; y += 8) for (let x = 8; x < T; x += 16) rectC(x, y, 1, 1, mult(c, 0.5));
    } break;
    default: for (let k = 0; k < (120 * alto) / T; k++) L.px((r() * T) | 0, y0 + ((r() * alto) | 0), mult(c, 0.93)); // liso
  }
}

function ventana(L: L, d: DisenoCasa, cx: number, cy: number) {
  const marco = col(d.marco), vidrio = d.luz ? LUZ(hex('#ffcf6e')) : hex('#1e2a44'), brillo = d.luz ? LUZ(hex('#fff1c4')) : hex('#4f86ee');
  const { rect, px } = L;
  if (d.ventana === 1) { // redonda
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r <= 9) px(cx + x, cy + y, r > 7.4 ? marco : vidrio); }
    rect(cx - 7, cy, 15, 1, marco); rect(cx, cy - 7, 1, 15, marco); px(cx - 4, cy - 4, brillo);
  } else if (d.ventana === 2) { // doble
    for (const dx of [-10, 2]) { rect(cx + dx - 1, cy - 10, 10, 20, marco); rect(cx + dx, cy - 9, 8, 18, vidrio); rect(cx + dx, cy - 1, 8, 1, marco); px(cx + dx + 1, cy - 8, brillo); }
  } else if (d.ventana === 3) { // arco
    for (let y = -12; y <= 10; y++) for (let x = -9; x <= 9; x++) {
      const dentro = y >= -3 || Math.hypot(x, y + 3) <= 9; if (!dentro) continue;
      const borde = y === 10 || Math.abs(x) >= 8 || (y < -3 && Math.hypot(x, y + 3) > 7.6);
      px(cx + x, cy + y, borde ? marco : vidrio);
    }
    rect(cx, cy - 10, 1, 20, marco); rect(cx - 8, cy + 1, 17, 1, marco); px(cx - 4, cy - 6, brillo);
  } else if (d.ventana === 4) { // alta y angosta
    rect(cx - 6, cy - 15, 12, 26, marco); rect(cx - 5, cy - 14, 10, 24, vidrio);
    for (const y of [cy - 6, cy + 2]) rect(cx - 5, y, 10, 1, marco); px(cx - 3, cy - 12, brillo);
  } else if (d.ventana === 5) { // vitral: arco con cristales de colores
    const colores = ['#fa39ba', '#4f86ee', '#3ddc97', '#ffcf6e'].map((h) => (d.luz ? LUZ(hex(h)) : mult(hex(h), 0.55)));
    for (let y = -12; y <= 10; y++) for (let x = -9; x <= 9; x++) {
      const dentro = y >= -3 || Math.hypot(x, y + 3) <= 9; if (!dentro) continue;
      const borde = y === 10 || Math.abs(x) >= 8 || (y < -3 && Math.hypot(x, y + 3) > 7.6);
      const plomo = (x + 9) % 5 === 0 || (y + 12) % 6 === 0;
      px(cx + x, cy + y, borde ? marco : plomo ? NEGRO : colores[(((x + 9) / 5) | 0) + (((y + 12) / 6) | 0) & 3]);
    }
  } else { // cuadrada
    rect(cx - 9, cy - 9, 18, 18, marco); rect(cx - 8, cy - 8, 16, 16, vidrio); rect(cx - 8, cy - 1, 16, 2, marco); rect(cx - 1, cy - 8, 2, 16, marco); px(cx - 6, cy - 6, brillo);
  }
  rect(cx - 11, cy + 11, 22, 2, mult(marco, 0.8)); // repisa
  if (d.persianas) for (const x0 of [cx - 17, cx + 12]) { rect(x0, cy - 10, 5, 21, mult(marco, 0.75)); for (let y = cy - 8; y < cy + 10; y += 3) rect(x0 + 1, y, 3, 1, mult(marco, 0.5)); }
  if (d.macetas) {
    rect(cx - 11, cy + 13, 22, 5, hex('#8d5524')); rect(cx - 11, cy + 13, 22, 1, hex('#b07a4a'));
    for (let x = cx - 9; x < cx + 10; x += 4) { rect(x, cy + 10, 2, 3, hex('#2a9d8f')); px(x, cy + 9, hex(['#fa39ba', '#ffcf6e', '#ff8db4', '#4f86ee'][((x - cx + 9) / 4) & 3])); }
  }
}
function puerta(L: L, d: DisenoCasa, y0: number, cristal = false) {
  const p = col(d.puerta), vidrio = d.luz ? LUZ(hex('#ffcf6e')) : hex('#1e2a44'), muro = col(d.paredBaja < IGUAL ? d.paredBaja : d.pared);
  if (!cristal && d.puertaEstilo === 5) { // redonda
    for (let y = 0; y < 36; y++) for (let x = 0; x < 28; x++) {
      const dx = x - 13.5, dy = y - 22, r = Math.hypot(dx, dy);
      if (y >= 22 ? Math.abs(dx) > 14 : r > 14) continue;
      L.px(18 + x, y0 + 28 + y, (y >= 22 ? Math.abs(dx) > 12 : r > 12) ? NEGRO : ((x - 2) % 6 === 0 ? mult(p, 0.75) : p));
    }
    L.rect(31, y0 + 44, 3, 3, hex('#ffcf6e'));
    for (let y = 0; y < 2; y++) for (let x = -14; x <= 14; x++) if (Math.hypot(x, 14 + y) > 0) L.px(32 + x, y0 + 63 - y, mult(muro, 0.7));
    return;
  }
  L.rect(20, y0 + 28, 24, 36, NEGRO); L.rect(22, y0 + 30, 20, 34, p);
  if (!cristal && d.puertaEstilo === 3) for (let y = 0; y < 10; y++) for (let x = 0; x < 24; x++) { // arco
    const dx = x - 11.5, dy = 10 - y; if (dx * dx + dy * dy > 144) L.px(20 + x, y0 + 28 + y, muro); else if (dx * dx + dy * dy > 100) L.px(20 + x, y0 + 28 + y, NEGRO);
  }
  if (cristal || d.puertaEstilo === 2) { L.rect(25, y0 + 33, 14, 18, vidrio); L.rect(31, y0 + 33, 2, 18, p); L.rect(25, y0 + 41, 14, 1, p); }
  else if (d.puertaEstilo === 0) for (let y = y0 + 34; y < y0 + 60; y += 8) L.rect(25, y, 14, 5, mult(p, 0.78));
  else if (d.puertaEstilo === 1) L.rect(22, y0 + 30, 1, 34, mult(p, 1.2));
  else if (d.puertaEstilo === 4) { // doble: dos hojas con tableros
    L.rect(31, y0 + 30, 2, 34, NEGRO);
    for (const x of [24, 34]) { L.rect(x, y0 + 34, 6, 12, mult(p, 0.78)); L.rect(x, y0 + 49, 6, 11, mult(p, 0.78)); }
    L.rect(28, y0 + 46, 2, 3, hex('#ffcf6e')); L.rect(34, y0 + 46, 2, 3, hex('#ffcf6e'));
    L.rect(18, y0 + 26, 28, 3, col(d.marco));
    return;
  } else L.rect(26, y0 + 36, 12, 1, mult(p, 0.7));
  L.rect(37, y0 + 46, 2, 3, hex('#ffcf6e')); // perilla
  L.rect(18, y0 + 26, 28, 3, col(d.marco)); // dintel
}
function toldo(L: L, d: DisenoCasa, y0: number) {
  const c = col(d.marco), c2 = col(d.pared);
  for (let x = 14; x < 50; x++) for (let y = 0; y < 8; y++) L.px(x, y0 + 18 + y, ((x - 14) >> 2) % 2 ? c : c2);
  for (let x = 14; x < 50; x += 4) L.rect(x, y0 + 26, 2, 2, c); // fleco
}
function balcon(L: L, d: DisenoCasa, y0: number) {
  const c = col(d.marco);
  L.rect(0, y0 + 50, T, 3, c); L.rect(0, y0 + 62, T, 2, mult(c, 0.7));
  for (let x = 2; x < T; x += 6) L.rect(x, y0 + 53, 2, 9, c);
}
/** Paneles solares sobre una franja de techo (de y0 a y1). */
function paneles(L: L, y0: number, y1: number) {
  const azul = hex('#1e3a6e'), linea = hex('#7fa8e8'), marco = hex('#c9c3b6');
  for (let x0 = 4; x0 + 16 <= T - 2; x0 += 20) {
    const a = Math.max(y0 + 3, y1 - 26), b = y1 - 5; if (b - a < 6) continue;
    for (let y = a; y < b; y++) for (let x = x0; x < x0 + 16; x++) {
      if (L.t[y * L.w + x] >>> 24 === 0) continue; // solo donde hay techo
      L.px(x, y, y === a || y === b - 1 || x === x0 || x === x0 + 15 ? marco : (x - x0) % 4 === 0 || (y - a) % 5 === 0 ? linea : azul);
    }
  }
}

/** Franja del techo de una cara (filas 0–RH). */
function techo(L: L, d: DisenoCasa, c: IdCara, semilla: number, para3d: boolean) {
  const H = alturaTecho(d), te = col(d.techo);
  if (d.techoEstilo === 2) { // azotea: barandal con huecos
    L.rect(0, H - 6, T, 6, mult(col(d.pared), 0.9)); L.rect(0, H - 7, T, 1, mult(te, 0.6));
    L.rect(0, 0, T, 3, te); for (let x = 0; x < T; x += 8) L.rect(x, 0, 3, H - 6, te);
    if (d.nieve) { L.rect(0, 0, T, 2, hex('#ffffff')); for (let x = 0; x < T; x += 8) L.rect(x, H - 8, 3, 1, hex('#ffffff')); }
    return;
  }
  // Una agua: los extremos altos son muro (con la orilla del techo arriba); lo demás son tejas.
  const esMuro = d.techoEstilo === 3 && lado(c) !== 'o';
  if (esMuro) material(L, d, 0, semilla * 11, false, H);
  for (let x = 0; x < T; x++) {
    const r = perfil(d, c, (x + 0.5) / T, para3d), corte = Math.round(H * (1 - r));
    for (let y = 0; y < H; y++) {
      if (y < corte) { L.t[y * T + x] = 0; continue; }
      if (esMuro) { if (y - corte < 3) L.t[y * T + x] = d.nieve && y - corte < 2 ? nevado(x, y) : mult(te, y - corte < 2 ? 0.85 : 0.5); continue; }
      if (d.nieve && y < H - 2 && (para3d || y - corte < Math.max(4, (H - corte) * 0.7))) { L.t[y * T + x] = nevado(x, y); continue; }
      const fila = (y / 4) | 0, teja = ((x + (fila % 2) * 4) / 8) | 0;
      L.t[y * T + x] = mult(te, y % 4 === 3 ? 0.62 : 0.85 + 0.15 * ((teja + fila) % 2));
    }
    if (r > 0 && !esMuro) { L.t[(H - 2) * T + x] = mult(te, 0.45); L.t[(H - 1) * T + x] = mult(te, 0.45); } // alero
  }
  if (d.paneles && !esMuro && (para3d ? inclinacion(d, lado(c)) : true)) paneles(L, 0, H - 2);
}

/** Chimenea, antena y bandera pintadas en la franja del techo (solo en el 3D World; el editor las pone en 3D). */
function objetosTecho(L: L, d: DisenoCasa, c: IdCara) {
  const RH = alturaTecho(d);
  if (d.chimenea && (c === 'od' || c === 'ei')) { // chimenea de ladrillo con humo
    const roja = hex('#8a3a2a'); L.rect(40, 4, 12, RH - 4, roja); L.rect(38, 2, 16, 4, mult(roja, 0.7));
    for (let y = 8; y < RH - 2; y += 5) L.rect(40, y, 12, 1, mult(roja, 0.7));
    for (const [x, y, rr] of [[46, 0, 2], [49, -1, 1]] as const) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (y + j >= 0) L.px(x + i, y + j, hex('#8a8aa3'));
  }
  if (d.antena && (c === 'oi' || c === 'ed')) { // antena parabólica
    const g = hex('#c9c3b6'), o = hex('#8a8aa3');
    L.rect(20, RH - 14, 2, 12, o);
    for (let y = -6; y <= 6; y++) for (let x = 0; x <= 5; x++) if (x * 2.2 >= Math.abs(y) * 0.9 && x <= 2 + Math.abs(y) * 0.4) L.px(14 + x, RH - 20 + y, x === 0 ? o : g);
    L.rect(20, RH - 21, 1, 1, hex('#fa39ba'));
  }
  if (d.bandera && c === 'fd') { // bandera de Undefined en un mástil
    const m = hex('#c9c3b6'); L.rect(6, 0, 1, RH - 2, m);
    for (let y = 1; y < 9; y++) for (let x = 7; x < 19; x++) L.px(x, y, (x + y) % 5 === 0 ? hex('#ffd3ee') : hex('#fa39ba'));
  }
}

// Letras de 3×5 px para la placa con el @usuario.
const LETRAS: Record<string, string> = {
  a: '010101111101101', b: '110101110101110', c: '011100100100011', d: '110101101101110', e: '111100110100111', f: '111100110100100',
  g: '011100101101011', h: '101101111101101', i: '111010010010111', j: '001001001101010', k: '101101110101101', l: '100100100100111',
  m: '101111111101101', n: '110101101101101', o: '010101101101010', p: '110101110100100', q: '010101101110011', r: '110101110101101',
  s: '011100010001110', t: '111010010010010', u: '101101101101111', v: '101101101101010', w: '101101111111101', x: '101101010101101',
  y: '101101010010010', z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100110101010', '7': '111001010010010', '8': '010101010101010', '9': '010101011001110',
  '@': '010101111100011', '_': '000000000000111', '-': '000000111000000', '.': '000000000000010',
};
/** El avatar 16×16 de la persona, a 2× y enmarcado, en el piso de arriba de los costados. */
function logo(L: L, d: DisenoCasa, y0: number, avatar: string) {
  const m = col(d.marco), x0 = 14, yy = y0 + 12;
  L.rect(x0 - 3, yy - 3, 38, 38, m); L.rect(x0 - 2, yy - 2, 36, 36, mult(m, 0.6)); L.rect(x0 - 1, yy - 1, 34, 34, hex('#1a0e20'));
  for (let i = 0; i < 256; i++) { const c = PALETA[parseInt(avatar[i], 16)]; if (c) L.rect(x0 + (i % 16) * 2, yy + ((i / 16) | 0) * 2, 2, 2, hex(c)); }
  if (d.neon) { const ne = col(d.neonColor); L.rect(x0 - 3, yy - 4, 38, 1, ne); L.rect(x0 - 3, yy + 35, 38, 1, ne); }
}
/** Placa con el nombre sobre la puerta: un letrero de 128 px repartido entre las dos mitades del frente. */
function placa(izq: Cara, der: Cara, d: DisenoCasa, y0: number, texto: string) {
  const s = texto.toLowerCase().slice(0, 25), e = s.length <= 14 ? 2 : 1; // letras al doble si el nombre cabe
  const w = s.length * 4 * e + 4, h = 5 * e + 4, x0 = Math.max(0, ((128 - w) / 2) | 0), yb = y0 + (e === 2 ? 2 : 5);
  const fondo = hex('#1a0e20'), borde = col(d.marco), letra = d.luz ? hex('#ffcf6e') : hex('#e8e0d0');
  const pon = (x: number, y: number, c: number) => { const cara = x < T ? izq : der; if (y >= 0 && y < cara.th) cara.tex[(y | 0) * T + (x % T)] = c; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pon(x0 + x, yb + y, y === 0 || y === h - 1 || x === 0 || x === w - 1 ? borde : fondo);
  [...s].forEach((ch, i) => { const g = LETRAS[ch]; if (g) for (let k = 0; k < 15; k++) if (g[k] === '1')
    for (let v = 0; v < e; v++) for (let u = 0; u < e; u++) pon(x0 + 2 + i * 4 * e + (k % 3) * e + u, yb + 2 + ((k / 3) | 0) * e + v, letra); });
}
/** En qué caras (planta baja) va el mural, según muralLugar. */
const CARAS_MURAL: IdCara[][] = [['fd'], ['oi', 'ed'], ['ai']];
/** Mural 16×16 pintado a 3× sobre el muro (lo transparente deja ver la pared). */
function mural(L: L, m: string, y0: number) {
  for (let i = 0; i < 256; i++) { const c = PALETA[parseInt(m[i], 16)]; if (c) L.rect(8 + (i % 16) * 3, y0 + ((i / 16) | 0) * 3, 3, 3, hex(c)); }
}
const FOCOS = ['#e63946', '#3ddc97', '#ffd166', '#4f86ee'].map(hex);
/** Serie de luces navideñas de colores bajo el alero. */
function seriesNavidad(L: L, y0: number, semilla: number) {
  const cable = hex('#1e4a2a');
  for (let x = 0; x < T; x++) {
    const y = y0 + 3 + Math.round(1.5 * Math.sin((x / T) * Math.PI * 4 + semilla));
    L.px(x, y, cable);
    if ((x + 2) % 6 === 0) { const c = LUZ(FOCOS[((x / 6) | 0) % 4]); L.rect(x, y + 1, 2, 3, c); }
  }
}
/** Luces alrededor de la puerta. */
function lucesPuerta(L: L, y0: number) {
  const cable = hex('#1e4a2a');
  L.rect(16, y0 + 23, 32, 1, cable); L.rect(16, y0 + 23, 1, 41, cable); L.rect(47, y0 + 23, 1, 41, cable);
  let k = 0;
  for (let x = 17; x < 47; x += 5) L.rect(x, y0 + 24, 2, 2, LUZ(FOCOS[k++ % 4]));
  for (let y = y0 + 29; y < y0 + 62; y += 5) { L.rect(14, y, 2, 2, LUZ(FOCOS[k++ % 4])); L.rect(48, y, 2, 2, LUZ(FOCOS[k++ % 4])); }
}
/** Corona navideña colgada en la puerta. */
function corona(L: L, y0: number) {
  const cx = 32, cy = y0 + 39;
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const r = Math.hypot(x, y); if (r <= 7 && r >= 3.6) L.px(cx + x, cy + y, hex((x * 3 + y * 5) & 3 ? '#1e6b3a' : '#3a9a5a')); }
  for (const [x, y] of [[-5, -3], [4, -5], [6, 2], [-3, 5], [0, -6]] as const) L.px(cx + x, cy + y, hex('#e63946'));
  L.rect(cx - 3, cy + 5, 6, 3, hex('#e63946')); L.px(cx - 3, cy + 8, hex('#e63946')); L.px(cx + 2, cy + 8, hex('#e63946'));
}
/** Carámbanos colgando del alero. */
function carambanos(L: L, y0: number, semilla: number) {
  const r = rnd(semilla * 31);
  for (let x = 1; x < T; x += 3 + ((r() * 3) | 0)) { const largo = 1 + ((r() * 4) | 0); for (let j = 0; j < largo; j++) L.px(x, y0 + j, hex(j === largo - 1 ? '#bfe3ff' : '#ffffff')); }
}
/** Nieve sobre las tejas. */
const nevado = (x: number, y: number) => hex(((x * 7 + y * 13) & 15) === 0 ? '#cfe6ff' : ((x * 5 + y * 3) & 7) === 0 ? '#e8f3ff' : '#ffffff');

/** Guirnalda de foquitos colgada bajo el techo. */
function guirnalda(L: L, y0: number, semilla: number) {
  const cable = hex('#2a2a3a'), colores = ['#ffcf6e', '#fa39ba', '#3ddc97', '#7fd3e6'].map(hex);
  for (let x = 0; x < T; x++) {
    const y = y0 + 8 + Math.round(2.5 * Math.sin((x / T) * Math.PI * 2));
    L.px(x, y, cable);
    if ((x + semilla) % 8 === 4) { const c = LUZ(colores[((x + semilla) >> 3) & 3]); L.px(x, y + 1, c); L.px(x, y + 2, c); }
  }
}

export type Cara = { tex: Tex; th: number };
export type TexturasCasa = { caras: Record<IdCara, Cara>; h: number; RH: number };

/**
 * Las 8 caras de una casita (dos por lado), cada una ya vista "de izquierda a derecha" por quien la mira de frente.
 * Con `para3d` las franjas de techo que la vista 3D inclina salen completas y sin objetos pintados.
 */
export function texturasCasa(d: DisenoCasa, usuario = '', avatar: string | null = null, para3d = false): TexturasCasa {
  const RH = alturaTecho(d), th = RH + d.pisos * T;
  const cara = (c: IdCara, semilla: number): Cara => {
    const L = lienzo(th), l = lado(c);
    techo(L, d, c, semilla, para3d);
    for (let n = 0; n < d.pisos; n++) {
      const y0 = RH + (d.pisos - 1 - n) * T; // n = 0 es la planta baja (abajo)
      material(L, d, y0, semilla * 7 + n, n === 0);
      if (n > 0) L.rect(0, y0 + T - 3, T, 3, col(d.marco)); // cornisa entre pisos
      if (n === d.pisos - 1 && d.neon) { const ne = col(d.neonColor); L.rect(0, y0, T, 3, LUZ(ne)); L.rect(0, y0 + 1, T, 1, LUZ(mult(ne, 1.6))); L.rect(0, y0 + 3, T, 2, mult(ne, 0.5)); }
      if (n === d.pisos - 1 && d.guirnalda) guirnalda(L, y0 + (d.neon ? 4 : 0), semilla);
      if (n === d.pisos - 1 && d.lucesNavidad) seriesNavidad(L, y0 + (d.neon ? 4 : 0), semilla);
      if (n === d.pisos - 1 && d.nieve) carambanos(L, y0, semilla);
      const costadoCalle = c === 'od' || c === 'ei'; // la mitad del costado que da a la calle lleva tu avatar arriba
      const conMural = n === 0 && d.mural && CARAS_MURAL[d.muralLugar]?.includes(c);
      if (conMural) mural(L, d.mural!, y0 + (c === 'fd' ? 13 : 8));
      else if (c === 'fi' && n === 0) {
        puerta(L, d, y0); if (d.toldo) toldo(L, d, y0);
        if (d.lucesNavidad) lucesPuerta(L, y0);
        if (d.corona) corona(L, y0);
      }
      else if (c === 'fi' && d.balcon) puerta(L, d, y0, true);
      else if (l === 'a') { if (n > 0 || c === 'ad') ventana(L, d, 32, y0 + 30); }
      else if (costadoCalle && n === d.pisos - 1 && avatar && /^[0-9a-f]{256}$/.test(avatar)) logo(L, d, y0, avatar);
      else ventana(L, d, 32, y0 + 30);
      if (n > 0 && d.balcon && l === 'f') balcon(L, d, y0);
      if (n === 0 && d.porche && l === 'f') { // porche: columnas en las orillas y viga
        const xc = c === 'fi' ? 2 : T - 7; L.rect(xc, y0 + 14, 5, 50, col(d.marco)); L.rect(xc - 1, y0 + 14, 7, 2, mult(col(d.marco), 0.7)); L.rect(0, y0 + 12, T, 3, mult(col(d.marco), 0.8));
      }
    }
    if (d.enredadera) { // enredadera que baja por la orilla del muro
      const r = rnd(semilla * 13), x0 = c === 'fd' || c === 'ad' ? T - 12 : 0;
      for (let k = 0; k < 7; k++) { const x = x0 + ((r() * 12) | 0); let y = RH + ((r() * 8) | 0); const largo = 20 + r() * (th - RH - 24);
        for (let j = 0; j < largo; j++, y++) { L.px(x + (((j / 6) | 0) % 2), y, hex(j % 5 ? '#2a9d8f' : '#3ddc97')); if (j % 7 === 3) L.px(x + 2, y, hex('#3ddc97')); } }
    }
    if (!para3d) objetosTecho(L, d, c);
    L.rect(0, th - 4, T, 4, mult(col(d.pared), 0.5)); // zócalo
    return { tex: L.t, th };
  };
  const caras = Object.fromEntries(CARAS.map((c, i) => [c, cara(c, i + 1)])) as Record<IdCara, Cara>;
  if (d.placa && usuario) placa(caras.fi, caras.fd, d, RH + (d.pisos - 1) * T, usuario);
  return { caras, h: alturaCasa(d), RH };
}

// ── Superficies extra para la vista 3D ─────────────────────────────
/** Tejas para la tapa de la mansarda y el techo de una agua (con paneles si los lleva). */
export function texturaTejas(d: DisenoCasa, alto = T): Tex {
  const L = lienzo(alto), te = col(d.techo);
  for (let y = 0; y < alto; y++) for (let x = 0; x < T; x++) {
    const fila = (y / 4) | 0, teja = ((x + (fila % 2) * 4) / 8) | 0;
    L.t[y * T + x] = d.nieve ? nevado(x, y) : mult(te, y % 4 === 3 ? 0.62 : 0.85 + 0.15 * ((teja + fila) % 2));
  }
  if (d.paneles) paneles(L, 0, alto);
  return L.t;
}
/** Piso de la azotea: losetas con (si los lleva) paneles solares. */
export function texturaAzotea(d: DisenoCasa): Tex {
  const L = lienzo(T), c = mult(col(d.pared), 0.75), r = rnd(9);
  L.rect(0, 0, T, T, c);
  for (let k = 0; k < 160; k++) L.px((r() * T) | 0, (r() * T) | 0, mult(c, 0.9 + r() * 0.15));
  for (let i = 0; i < T; i += 16) { L.rect(i, 0, 1, T, mult(c, 0.8)); L.rect(0, i, T, 1, mult(c, 0.8)); }
  if (d.nieve) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (((x * 3 + y * 7) & 7) !== 0) L.px(x, y, nevado(x, y));
  if (d.paneles) paneles(L, 20, 60);
  return L.t;
}
/** Ladrillo de la chimenea (vista 3D). */
export function texturaChimenea(): Tex {
  const L = lienzo(T), roja = hex('#8a3a2a');
  L.rect(0, 0, T, T, roja);
  for (let f = 0; f < 11; f++) { L.rect(0, f * 6, T, 1, mult(roja, 0.7)); for (let x = (f % 2) * 6; x < T; x += 12) L.rect(x, f * 6, 1, 6, mult(roja, 0.7)); }
  return L.t;
}
/** Antena parabólica y bandera como objetos sobre el techo (vista 3D). */
export function objetoTecho(k: 'antena' | 'bandera' | 'humo'): Tex {
  const { t, rect, px } = sprite();
  if (k === 'antena') {
    const g = hex('#c9c3b6'), o = hex('#8a8aa3');
    rect(31, 30, 3, 34, o); rect(24, 60, 17, 4, o);
    for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const r = Math.hypot(x, y * 1.15); if (r <= 16) px(32 + x, 22 + y, r > 14 ? o : g); }
    rect(31, 20, 3, 3, hex('#fa39ba'));
  } else if (k === 'bandera') {
    rect(12, 2, 3, 62, hex('#c9c3b6'));
    for (let y = 4; y < 26; y++) for (let x = 15; x < 52; x++) px(x, y + Math.round(Math.sin(x / 6) * 2), (x + y) % 9 === 0 ? hex('#ffd3ee') : hex('#fa39ba'));
  } else for (const [x, y, rr] of [[30, 52, 7], [36, 38, 6], [30, 24, 5], [36, 12, 4]] as const) // humo
    for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (i * i + j * j <= rr * rr) px(x + i, y + j, rgba(170, 170, 190, 255));
  return t;
}

// ── Sprites del jardín ─────────────────────────────────────────────
function sprite() { return lienzo(T); }
/** Buzón con el nombre (sprite frente a cada casita). */
export function buzon(d: DisenoCasa): Tex {
  const { t, rect } = sprite();
  const c = col(d.puerta);
  rect(30, 40, 4, 24, NEGRO);
  rect(22, 26, 20, 15, c); rect(22, 26, 20, 2, mult(c, 1.25)); rect(24, 31, 16, 2, mult(c, 0.55));
  rect(42, 22, 2, 10, hex('#e63946')); rect(42, 22, 6, 4, hex('#e63946'));
  return t;
}
/** Cerca al frente del jardín (un tramo de una celda): madera, reja o seto. */
export function cerca(d: DisenoCasa): Tex {
  const { t, rect, px } = sprite();
  if (d.cercaEstilo === 1) { // reja de hierro con puntas
    const n = hex('#2a2a3a'), b = hex('#4a4a5e');
    rect(0, 42, T, 3, n); rect(0, 58, T, 3, n);
    for (let x = 2; x < T; x += 6) { rect(x, 36, 2, 28, n); px(x, 35, b); px(x + 1, 35, b); px(x, 34, n); }
    return t;
  }
  if (d.cercaEstilo === 2) { // seto
    const r = rnd(5);
    for (let y = 38; y < T; y++) for (let x = 0; x < T; x++) {
      const borde = y < 41 && r() < 0.5; if (borde) continue;
      px(x, y, hex(((x * 7 + y * 3) & 7) === 0 ? '#3ddc97' : y > 58 ? '#1e6b52' : '#2a9d8f'));
    }
    return t;
  }
  const c = col(d.marco === 8 ? 11 : d.marco);
  for (let x = 2; x < T; x += 8) { rect(x, 40, 5, 24, c); rect(x + 1, 38, 3, 2, c); }
  rect(0, 46, T, 3, mult(c, 0.85)); rect(0, 56, T, 3, mult(c, 0.85));
  return t;
}
/** Decoración extra junto a la casita. */
export function decoracion(k: number): { tex: Tex; escala: number; solido: number } | null {
  const { t, rect, px } = sprite();
  if (k === 1) { const m = hex('#8d5524'); rect(8, 44, 48, 5, m); rect(8, 36, 48, 4, m); rect(10, 49, 3, 15, NEGRO); rect(51, 49, 3, 15, NEGRO); rect(10, 30, 3, 14, NEGRO); rect(51, 30, 3, 14, NEGRO); return { tex: t, escala: 0.6, solido: 0.2 }; }
  if (k === 2) { const c = hex('#fa39ba'), n = hex('#1a1a1a');
    for (const cx of [16, 48]) for (let a = 0; a < 64; a++) { const an = (a / 64) * Math.PI * 2; px(cx + Math.cos(an) * 10, 52 + Math.sin(an) * 10, n); }
    for (let i = 0; i < 20; i++) { px(16 + i, 52 - i * 0.6, c); px(32 + i * 0.8, 40, c); px(30 + i * 0.4, 52 - i * 0.6, c); } rect(26, 36, 8, 2, n); rect(44, 34, 6, 2, n);
    return { tex: t, escala: 0.6, solido: 0.15 }; }
  if (k === 3) { // fogata
    for (const [x, y, w] of [[18, 58, 28], [22, 55, 20]] as const) rect(x, y, w, 3, hex('#5a3a22'));
    for (let y = 0; y < 22; y++) for (let x = -10; x <= 10; x++) { const lim = 10 * (1 - y / 22); if (Math.abs(x) <= lim) px(32 + x, 54 - y, hex(Math.abs(x) < lim * 0.35 ? '#fff1c4' : Math.abs(x) < lim * 0.7 ? '#ffcf6e' : '#e63946')); }
    for (const [x, y] of [[26, 20], [38, 16], [31, 12]] as const) rect(x, y, 2, 2, hex('#ffcf6e'));
    return { tex: t, escala: 0.6, solido: 0.2 }; }
  if (k === 4 || k === 5) { // perrito / gato sentado
    const c = hex(k === 4 ? '#c98a52' : '#5a5a6a'), o = hex(k === 4 ? '#8d5524' : '#3a3a48');
    rect(22, 40, 20, 18, c); rect(20, 56, 6, 8, c); rect(38, 56, 6, 8, c); // cuerpo y patas
    rect(24, 24, 18, 16, c); px(29, 30, NEGRO); px(36, 30, NEGRO); rect(31, 34, 3, 2, NEGRO); // cabeza
    if (k === 4) { rect(20, 24, 5, 12, o); rect(41, 24, 5, 12, o); rect(42, 46, 10, 3, c); rect(30, 37, 4, 3, hex('#e63946')); }
    else { rect(24, 20, 4, 5, c); rect(38, 20, 4, 5, c); rect(42, 50, 3, 12, c); rect(42, 48, 8, 3, c); px(29, 30, hex('#3ddc97')); px(36, 30, hex('#3ddc97')); }
    rect(22, 40, 20, 2, o);
    return { tex: t, escala: 0.45, solido: 0.1 }; }
  if (k === 6) { // máquina arcade
    const m = hex('#6a2f9a'), o = mult(m, 0.6);
    rect(18, 6, 28, 58, m); rect(18, 6, 3, 58, o); rect(43, 6, 3, 58, o);
    rect(21, 8, 22, 6, hex('#fa39ba')); for (let x = 23; x < 41; x += 3) px(x, 10, hex('#ffd3ee'));
    rect(22, 17, 20, 16, NEGRO); rect(24, 19, 16, 12, hex('#1e3a6e')); rect(27, 22, 3, 3, hex('#3ddc97')); rect(34, 26, 3, 3, hex('#ffcf6e'));
    rect(20, 35, 24, 8, mult(m, 1.2)); rect(25, 37, 2, 4, NEGRO); px(25, 36, hex('#e63946')); rect(33, 38, 3, 2, hex('#4f86ee')); rect(38, 38, 3, 2, hex('#fa39ba'));
    rect(26, 48, 12, 3, NEGRO);
    return { tex: t, escala: 0.75, solido: 0.2 }; }
  if (k === 7) { // robot
    const g = hex('#8a8aa3'), o = hex('#5a5a6a');
    rect(31, 4, 2, 6, o); rect(30, 2, 4, 3, hex('#fa39ba'));
    rect(22, 10, 20, 14, g); rect(25, 14, 5, 4, hex('#3ddc97')); rect(34, 14, 5, 4, hex('#3ddc97')); rect(27, 20, 10, 2, o);
    rect(20, 26, 24, 20, g); rect(24, 30, 16, 8, o); for (let x = 26; x < 38; x += 4) px(x, 33, hex('#ffcf6e'));
    rect(14, 28, 5, 14, o); rect(45, 28, 5, 14, o); rect(24, 46, 6, 16, o); rect(34, 46, 6, 16, o); rect(22, 60, 10, 4, g); rect(32, 60, 10, 4, g);
    return { tex: t, escala: 0.6, solido: 0.15 }; }
  if (k === 8) { // telescopio
    const b = hex('#e8e0d0'), o = hex('#5a5a6a');
    for (let i = 0; i < 30; i++) rect(16 + i, 30 - (i * 0.55) | 0, 3, 7, i > 25 ? NEGRO : b);
    rect(30, 30, 4, 4, o);
    for (let i = 0; i < 28; i++) { px(31 - i * 0.5, 34 + i, o); px(32 + i * 0.5, 34 + i, o); px(32, 34 + i, o); }
    return { tex: t, escala: 0.65, solido: 0.1 }; }
  if (k === 9) { // moto
    const c = hex('#e63946'), n = hex('#1a1a1a');
    for (const cx of [16, 48]) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r <= 9 && r > 6) px(cx + x, 52 + y, n); else if (r <= 2) px(cx + x, 52 + y, hex('#8a8aa3')); }
    rect(20, 38, 22, 8, c); rect(24, 34, 12, 5, c); rect(18, 36, 6, 3, n); rect(40, 30, 3, 10, hex('#8a8aa3')); rect(38, 28, 8, 3, n);
    rect(22, 46, 18, 3, hex('#8a8aa3')); px(46, 38, hex('#ffcf6e'));
    return { tex: t, escala: 0.6, solido: 0.15 }; }
  return null;
}
/** Decoración del jardín. Devuelve la textura y su escala en el mundo (los árboles son altos). */
export function jardin(k: number): { tex: Tex; escala: number; solido: number } | null {
  const { t, rect, px } = sprite();
  const elipse = (cx: number, cy: number, rx: number, ry: number, f: (x: number, y: number) => number) => {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) px(cx + x, cy + y, f(x, y));
  };
  if (k === 1) { // flores
    for (const [x, c] of [[16, '#fa39ba'], [26, '#ffcf6e'], [36, '#4f86ee'], [46, '#ff8db4']] as const) {
      rect(x, 50, 2, 14, hex('#2a9d8f')); rect(x - 3, 46, 8, 5, hex(c)); px(x, 48, hex('#ffffff'));
    }
    rect(10, 60, 44, 4, hex('#3a2a1e'));
    return { tex: t, escala: 0.55, solido: 0 };
  }
  if (k === 2) { elipse(32, 50, 20, 13, (x, y) => hex(((x * 7 + y * 3) & 7) ? '#2a9d8f' : '#3ddc97')); return { tex: t, escala: 0.55, solido: 0.15 }; }
  if (k === 3) { rect(31, 22, 3, 42, 0xff2a2a3a >>> 0); rect(26, 14, 13, 10, 0xff2a2a3a >>> 0); rect(28, 16, 9, 6, hex('#ffcf6e')); rect(24, 12, 17, 2, 0xff2a2a3a >>> 0); rect(27, 62, 11, 2, 0xff2a2a3a >>> 0); return { tex: t, escala: 1.1, solido: 0.12 }; }
  if (k === 4) { // árbol
    rect(29, 34, 6, 30, hex('#5a3a22')); rect(29, 34, 2, 30, hex('#7a5232'));
    elipse(32, 22, 22, 18, (x, y) => hex(((x * 5 + y * 3) & 7) === 0 ? '#3ddc97' : (y > 8 ? '#1e6b52' : '#2a9d8f')));
    return { tex: t, escala: 2.0, solido: 0.2 };
  }
  if (k === 5) { // cactus (saguaro)
    const v = hex('#3a8f5a'), o = hex('#2a6b44');
    rect(27, 10, 10, 54, v); rect(27, 10, 3, 54, o);
    rect(14, 26, 6, 18, v); rect(14, 40, 14, 6, v); rect(44, 18, 6, 18, v); rect(36, 32, 14, 6, v);
    for (let y = 14; y < 60; y += 6) { px(33, y, hex('#e8e0d0')); px(30, y + 3, hex('#e8e0d0')); }
    px(30, 9, hex('#fa39ba')); px(33, 8, hex('#fa39ba')); px(36, 9, hex('#fa39ba')); // flor
    return { tex: t, escala: 1.2, solido: 0.15 };
  }
  if (k === 6) { // nopal con tunas
    const v = hex('#4f9a5a'), o = hex('#2f6b3a'), tuna = hex('#e63946');
    const penca = (cx: number, cy: number, rx: number, ry: number) => elipse(cx, cy, rx, ry, (x, y) => ((x * 3 + y * 5) & 7) === 0 ? hex('#e8e0d0') : x < -rx / 2 ? o : v);
    penca(32, 50, 9, 13); penca(20, 30, 8, 11); penca(43, 28, 7, 10); penca(30, 14, 6, 9);
    for (const [x, y] of [[16, 19], [24, 19], [46, 18], [28, 5], [34, 6]] as const) { rect(x, y, 3, 3, tuna); px(x + 1, y - 1, hex('#ffcf6e')); }
    return { tex: t, escala: 0.8, solido: 0.15 };
  }
  if (k === 7) { // palmera
    const tronco = hex('#8d5524');
    for (let y = 18; y < 64; y++) rect(30 + Math.round(Math.sin(y / 12) * 2), y, 4, 1, y % 4 === 0 ? mult(tronco, 0.7) : tronco);
    for (const [dx, dy] of [[-1, 0.3], [1, 0.3], [-1, -0.4], [1, -0.4], [0.2, -1]] as const)
      for (let i = 0; i < 22; i++) { const x = 32 + dx * i, y = 16 + dy * i + (i * i) / 30; rect(x, y, 2, 3, hex(i % 3 ? '#2a9d8f' : '#3ddc97')); }
    rect(29, 16, 6, 4, hex('#5a3a22'));
    return { tex: t, escala: 2.0, solido: 0.15 };
  }
  if (k === 8) { // girasoles
    for (const [x, h] of [[16, 26], [32, 34], [48, 22]] as const) {
      rect(x, 64 - h, 2, h, hex('#2a9d8f')); rect(x + 2, 64 - h / 2, 4, 2, hex('#3ddc97'));
      elipse(x + 1, 64 - h - 2, 6, 6, (a, b) => (Math.hypot(a, b) < 3 ? hex('#5a3a22') : hex('#ffd166')));
    }
    return { tex: t, escala: 0.8, solido: 0 };
  }
  if (k === 9) { // pino
    rect(30, 50, 4, 14, hex('#5a3a22'));
    for (let y = 4; y < 52; y++) { const w = Math.round(((y - 4) % 16) * 0.9 + (y - 4) / 3); rect(32 - w, y, w * 2, 1, hex((y + w) % 5 ? '#1e6b52' : '#2a9d8f')); }
    px(32, 3, hex('#ffcf6e'));
    return { tex: t, escala: 2.0, solido: 0.2 };
  }
  return null;
}

// ── Jardín libre: un catálogo único de adornos ─────────────────────
type Adorno = { tex: Tex; escala: number; solido: number };
const cacheAdornos = new Map<number, Adorno | null>();
/** Sprite de un adorno de ADORNOS (escala en unidades del mundo; `solido` = radio con el que choca quien camina). */
export function adorno(k: number): Adorno | null {
  if (cacheAdornos.has(k)) return cacheAdornos.get(k)!;
  const a = k < 9 ? jardin(k + 1) : k < 18 ? decoracion(k - 8) : extra(k);
  cacheAdornos.set(k, a);
  return a;
}
function extra(k: number): Adorno | null {
  const { t, rect, px } = sprite();
  const elipse = (cx: number, cy: number, rx: number, ry: number, f: (x: number, y: number) => number) => {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) px(cx + x, cy + y, f(x, y));
  };
  if (k === 18) { // árbol de Navidad con esferas, foquitos y estrella
    rect(29, 54, 6, 10, hex('#5a3a22'));
    for (let y = 8; y < 56; y++) { const w = Math.round(((y - 8) % 16) * 0.8 + (y - 8) / 3.2); rect(32 - w, y, w * 2, 1, hex((y + w) % 6 ? '#1e6b3a' : '#2a8a4a')); }
    const r = rnd(18);
    for (let i = 0; i < 16; i++) { const y = 14 + ((r() * 38) | 0), w = Math.round(((y - 8) % 16) * 0.8 + (y - 8) / 3.2) - 1, x = 32 - w + ((r() * w * 2) | 0); rect(x, y, 2, 2, LUZ(FOCOS[i % 4])); }
    for (const [x, y] of [[32, 2], [31, 3], [33, 3], [30, 4], [34, 4], [32, 4], [31, 5], [33, 5], [32, 6], [30, 6], [34, 6]] as const) px(x, y, LUZ(hex('#ffd166')));
    return { tex: t, escala: 1.6, solido: 0.2 };
  }
  if (k === 19) { // nochebuenas en macetas
    for (const cx of [18, 46]) {
      rect(cx - 7, 52, 14, 12, hex('#b5523b')); rect(cx - 8, 50, 16, 3, hex('#8d3a2a'));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; for (let j = 2; j < 9; j++) px(cx + Math.cos(a) * j, 40 + Math.sin(a) * j * 0.8, hex(j > 6 ? '#b0182a' : '#e63946')); }
      for (const [x, y] of [[-8, 46], [7, 47], [-2, 48]] as const) rect(cx + x, y, 3, 2, hex('#2a6b44'));
      rect(cx - 1, 39, 3, 3, hex('#ffd166'));
    }
    return { tex: t, escala: 0.6, solido: 0.1 };
  }
  if (k === 20) { // piñata de picos colgada de un poste
    rect(6, 4, 3, 60, hex('#5a3a22')); rect(6, 4, 30, 2, hex('#5a3a22')); rect(34, 6, 1, 10, hex('#c9c3b6'));
    elipse(34, 26, 9, 9, (x, y) => hex(((x + y + 20) >> 2) % 3 === 0 ? '#fa39ba' : ((x + y + 20) >> 2) % 3 === 1 ? '#ffd166' : '#4f86ee'));
    const picos: [number, number, string][] = [[34, 12, '#3ddc97'], [21, 22, '#e63946'], [47, 22, '#ffd166'], [26, 38, '#4f86ee'], [42, 38, '#fa39ba']];
    for (const [x, y, c] of picos) { const dx = Math.sign(x - 34), dy = Math.sign(y - 26); for (let i = 0; i < 7; i++) rect(x - dx * i - 1 + (dx ? 0 : 0), y - dy * i, 3 - ((i / 3) | 0), 2, hex(c)); rect(x, y + 2, 1, 5, hex(c)); }
    return { tex: t, escala: 1.0, solido: 0.1 };
  }
  if (k === 21) { // nacimiento: portal con techito y figuras
    const m = hex('#8d5524'); rect(8, 20, 4, 44, m); rect(52, 20, 4, 44, m);
    for (let i = 0; i < 26; i++) { rect(32 - i, 6 + i * 0.55, 2, 3, mult(m, 0.8)); rect(31 + i, 6 + i * 0.55, 2, 3, mult(m, 0.8)); }
    rect(12, 56, 40, 8, hex('#c9a35a'));
    for (const [x, c, h] of [[18, '#4f86ee', 22], [44, '#8d5524', 24]] as const) { rect(x - 4, 64 - h, 8, h - 6, hex(c)); elipse(x, 64 - h - 2, 3, 3, () => hex('#f1c27d')); }
    rect(27, 52, 10, 5, hex('#c98a52')); elipse(32, 51, 3, 2, () => hex('#f1c27d'));
    for (const [x, y] of [[32, 2], [31, 1], [33, 1], [32, 0]] as const) px(x, y + 1, LUZ(hex('#ffd166')));
    return { tex: t, escala: 0.9, solido: 0.25 };
  }
  if (k === 22) { // muñeco de nieve
    const b = hex('#ffffff'), s = hex('#cfe6ff');
    elipse(32, 52, 13, 11, (x, y) => (x + y > 10 ? s : b)); elipse(32, 33, 10, 9, (x, y) => (x + y > 8 ? s : b)); elipse(32, 17, 8, 7, (x, y) => (x + y > 6 ? s : b));
    rect(24, 6, 16, 3, NEGRO); rect(27, 0, 10, 7, NEGRO); rect(27, 5, 10, 1, hex('#e63946'));
    px(29, 15, NEGRO); px(35, 15, NEGRO); rect(32, 18, 5, 2, hex('#f4a261'));
    rect(24, 24, 16, 3, hex('#e63946')); rect(36, 26, 3, 8, hex('#e63946'));
    for (const y of [31, 36, 41]) rect(31, y, 2, 2, NEGRO);
    for (let i = 0; i < 10; i++) { px(21 - i, 31 - i * 0.6, hex('#5a3a22')); px(43 + i, 31 - i * 0.6, hex('#5a3a22')); }
    return { tex: t, escala: 0.8, solido: 0.2 };
  }
  if (k === 23) { // regalos
    const cajas: [number, number, number, number, string, string][] = [[8, 44, 22, 20, '#e63946', '#ffd166'], [30, 38, 18, 26, '#4f86ee', '#ffffff'], [46, 50, 14, 14, '#3ddc97', '#e63946']];
    for (const [x, y, w, h, c, l] of cajas) {
      rect(x, y, w, h, hex(c)); rect(x, y, w, 2, mult(hex(c), 1.2)); rect(x + w / 2 - 1, y, 3, h, hex(l)); rect(x, y + 4, w, 2, hex(l));
      rect(x + w / 2 - 5, y - 4, 4, 4, hex(l)); rect(x + w / 2 + 2, y - 4, 4, 4, hex(l));
    }
    return { tex: t, escala: 0.55, solido: 0.15 };
  }
  if (k === 24) { // farolitos (luminarias de papel con vela)
    for (const cx of [12, 32, 52]) {
      rect(cx - 6, 46, 12, 18, LUZ(hex('#f4c27a'))); rect(cx - 6, 46, 12, 2, hex('#c98a52')); rect(cx - 6, 46, 1, 18, hex('#c98a52'));
      rect(cx - 1, 52, 3, 6, LUZ(hex('#fff1c4'))); px(cx, 51, LUZ(hex('#ffd166')));
      for (let y = 49; y < 62; y += 4) px(cx + 3, y, hex('#e0a860'));
    }
    return { tex: t, escala: 0.5, solido: 0 };
  }
  if (k === 25) { // fuente
    const p = hex('#a8a2b4'), o = hex('#6a6478'), a = hex('#7fd3e6');
    elipse(32, 56, 26, 7, (x, y) => (y < -3 ? o : p)); elipse(32, 54, 22, 4, () => a);
    rect(29, 28, 6, 26, p); elipse(32, 28, 12, 3, (x, y) => (y < 0 ? o : p)); elipse(32, 27, 9, 2, () => a);
    for (let i = 0; i < 10; i++) { px(32 - i * 0.9, 18 + i * i * 0.12, a); px(32 + i * 0.9, 18 + i * i * 0.12, a); }
    rect(31, 12, 2, 8, a);
    return { tex: t, escala: 0.8, solido: 0.3 };
  }
  if (k === 26) { // huerto: surcos con lechugas y zanahorias
    for (const y of [40, 50, 60]) { rect(4, y, 56, 4, hex('#5a3a22')); for (let x = 8; x < 58; x += 8) { elipse(x, y - 2, 3, 3, (a, b) => hex((a + b) & 1 ? '#3ddc97' : '#2a9d8f')); if (y === 50) rect(x - 1, y - 7, 2, 3, hex('#f4a261')); } }
    rect(4, 30, 2, 34, hex('#8d5524')); rect(2, 28, 10, 6, hex('#e8e0d0'));
    return { tex: t, escala: 0.6, solido: 0 };
  }
  if (k === 27) { // columpio
    const m = hex('#8d5524');
    for (let i = 0; i < 52; i++) { px(8 + i * 0.2, 12 + i, m); px(9 + i * 0.2, 12 + i, m); px(56 - i * 0.2, 12 + i, m); px(55 - i * 0.2, 12 + i, m); }
    rect(6, 10, 52, 4, m);
    rect(23, 14, 1, 32, hex('#c9c3b6')); rect(40, 14, 1, 32, hex('#c9c3b6')); rect(20, 46, 24, 4, hex('#e63946'));
    return { tex: t, escala: 1.1, solido: 0.25 };
  }
  return null;
}

/** Suelo del jardín (frente y pasillo de la parcela). 0 = el pasto del Barrio. */
export function texturaSuelo(k: number): Tex | null {
  if (k <= 0 || k >= SUELOS.length) return null;
  const L = lienzo(T), r = rnd(40 + k);
  if (k === 1) { // grava
    L.rect(0, 0, T, T, hex('#8a8494'));
    for (let i = 0; i < 700; i++) L.px((r() * T) | 0, (r() * T) | 0, hex(['#a8a2b4', '#6a6478', '#b6b0c4', '#77718a'][(r() * 4) | 0]));
  } else if (k === 2) { // lajas
    L.rect(0, 0, T, T, hex('#3a3442'));
    for (let y = 0; y < T; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < T; x += 16) {
      const c = hex(['#9a94a8', '#a8a2b4', '#8a8494'][((x + y) >> 4) % 3 & 3] ?? '#9a94a8');
      L.rect(x + 1, y + 1, 14, 14, c); L.rect(x + 1, y + 14, 14, 1, mult(c, 0.8));
    }
  } else if (k === 3) { // nieve
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) L.px(x, y, r() < 0.06 ? hex('#cfe6ff') : r() < 0.1 ? hex('#e8f3ff') : hex('#f4f8ff'));
  } else if (k === 4) { // flores silvestres
    L.rect(0, 0, T, T, hex('#2f6b24'));
    for (let i = 0; i < 500; i++) L.px((r() * T) | 0, (r() * T) | 0, hex(r() < 0.5 ? '#3a7a2a' : '#52a83d'));
    for (let i = 0; i < 60; i++) { const x = (r() * 62) | 0, y = (r() * 62) | 0, c = hex(['#fa39ba', '#ffd166', '#ffffff', '#7fd3e6'][(r() * 4) | 0]); L.px(x, y, c); L.px(x + 1, y, c); L.px(x, y + 1, c); }
  } else { // tierra
    L.rect(0, 0, T, T, hex('#6a4a2e'));
    for (let i = 0; i < 600; i++) L.px((r() * T) | 0, (r() * T) | 0, hex(r() < 0.5 ? '#5a3a22' : '#7a5636'));
  }
  return L.t;
}

/** Trofeo dorado junto al buzón de las casitas ganadoras del concurso. */
export function trofeo(): Tex {
  const { t, rect, px } = sprite();
  const o = hex('#ffd166'), b = hex('#fff1c4'), s = hex('#c9952e');
  rect(22, 54, 20, 10, hex('#5a3a22')); rect(24, 50, 16, 4, s);
  rect(30, 40, 4, 10, s);
  for (let y = 10; y < 40; y++) { const w = Math.round(14 - ((y - 10) / 30) ** 2 * 12); rect(32 - w, y, w * 2, 1, y < 13 ? b : o); px(32 - w, y, s); }
  for (let y = 14; y < 28; y++) { px(15 - ((y - 14) / 5), y, s); px(48 + ((y - 14) / 5), y, s); }
  rect(26, 16, 2, 14, b);
  for (const [x, y] of [[32, 22], [31, 23], [33, 23], [32, 24], [30, 24], [34, 24]] as const) px(x, y, hex('#fa39ba'));
  return t;
}

// ── Postal (imagen de la casita de frente, para compartir) ─────────
/** La casita de frente con su jardín, en pixeles (sin navegador): para la imagen al compartir. */
export function postal(d: DisenoCasa, usuario: string, avatar: string | null): { px: Uint32Array; w: number; h: number } {
  const t = texturasCasa(d, usuario, avatar), th = t.caras.fi.th;
  const w = 256, suelo = 40, h = Math.max(150, th + suelo + 24), piso = h - suelo, px = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) { const k = y / piso; const c = y < piso ? rgba(26 + 64 * k, 15 + 27 * k, 48 + 42 * k) : 0; px.fill(c, y * w, (y + 1) * w); }
  const ts = texturaSuelo(d.suelo);
  for (let y = piso; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = ts ? ts[((y - piso) & 63) * T + (x & 63)] : hex(((x * 7 + y * 13) & 7) === 0 ? '#3a7a2a' : '#2f6b24');
  const pon = (tex: Tex, tw: number, tht: number, x0: number, y0: number, e = 1) => {
    const W = Math.round(tw * e), H = Math.round(tht * e);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = tex[((y / e) | 0) * tw + ((x / e) | 0)], X = x0 + x, Y = y0 + y;
      if (c >>> 24 && X >= 0 && Y >= 0 && X < w && Y < h) px[Y * w + X] = (c | 0xff000000) >>> 0;
    }
  };
  const x0 = 48, base = piso + 6;
  pon(t.caras.fi.tex, T, th, x0, base - th); pon(t.caras.fd.tex, T, th, x0 + T, base - th);
  // El jardín, de atrás hacia adelante: 1 celda = 64 px, como en el mundo.
  const sprite = (tex: Tex, cx: number, fila: number, escala: number) => { const s = escala; pon(tex, T, T, Math.round(x0 + cx * T - (T * s) / 2), Math.round(base + (fila - 3.5) * 8 - T * s), s); };
  for (const [k, c, f] of [...d.objetos].sort((a, b) => a[2] - b[2])) { const a = adorno(k); if (a) sprite(a.tex, posHueco(c, f).x, Math.max(f, 4), a.escala); }
  sprite(buzon(d), 0.35, 5, 0.55);
  if (d.cerca) { const ct = cerca(d); for (const dx of [0.25, 0.75, 1.25, 1.75]) sprite(ct, dx, 6, 0.5); }
  return { px, w, h };
}
