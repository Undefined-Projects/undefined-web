/**
 * Las casitas del Barrio (Undefined 3D World): el diseño que guarda cada persona y sus texturas de pixel art.
 *
 * Una casita ocupa 2×2 celdas y tiene de 1 a 3 pisos. Cada cara del muro es una textura de 64 px de ancho y
 * 64 px por piso + el techo, así que el motor la estira de forma uniforme a toda la altura (piso = 1 unidad).
 * Los pixeles transparentes (alfa 0) se saltan: así se recorta el techo a dos aguas o el barandal de la azotea.
 * Sin dependencias del navegador: lo usan el motor 3D y el editor de /cuenta.
 */
import { PALETA } from '@/lib/avatar';

export const T = 64;
export type Tex = Uint32Array;

export type DisenoCasa = {
  pisos: number; techoEstilo: number; material: number;
  pared: number; techo: number; puerta: number; marco: number;
  ventana: number; balcon: boolean; toldo: boolean; neon: boolean; luz: boolean; jardin: number;
  // Detalles (v2): si faltan en un diseño viejo, toman el valor inicial.
  puertaEstilo: number; paredBaja: number; neonColor: number; decoracion: number;
  persianas: boolean; macetas: boolean; enredadera: boolean; chimenea: boolean; placa: boolean; porche: boolean; cerca: boolean;
};
export const COLORES_CASA = [
  ['#e8e0d0', 'Hueso'], ['#fa39ba', 'Rosa'], ['#4f86ee', 'Azul'], ['#3ddc97', 'Verde'],
  ['#ffcf6e', 'Ámbar'], ['#b5523b', 'Ladrillo'], ['#a32198', 'Violeta'], ['#5a4f6a', 'Piedra'],
  ['#1f1a2a', 'Carbón'], ['#7fd3e6', 'Cielo'], ['#f4a261', 'Durazno'], ['#ffffff', 'Blanco'],
] as const;
export const PISOS = ['1 piso', '2 pisos', '3 pisos'] as const;
export const TECHOS = ['Tejas', 'Dos aguas', 'Azotea'] as const;
export const MATERIALES = ['Tablas', 'Ladrillo', 'Piedra', 'Liso'] as const;
export const VENTANAS = ['Cuadrada', 'Redonda', 'Doble', 'Arco'] as const;
export const JARDINES = ['Nada', 'Flores', 'Arbusto', 'Farol', 'Árbol', 'Cactus'] as const;
export const PUERTAS = ['Tableros', 'Lisa', 'Con vidrio', 'Arco'] as const;
export const DECORACIONES = ['Nada', 'Banca', 'Bicicleta', 'Fogata', 'Perrito', 'Gato'] as const;
export const DISENO_INICIAL: DisenoCasa = {
  pisos: 1, techoEstilo: 1, material: 0, pared: 0, techo: 5, puerta: 2, marco: 8,
  ventana: 0, balcon: false, toldo: true, neon: false, luz: true, jardin: 1,
  puertaEstilo: 0, paredBaja: 12, neonColor: 1, decoracion: 0,
  persianas: false, macetas: false, enredadera: false, chimenea: false, placa: true, porche: false, cerca: false,
};
/** Rango de cada campo numérico (se valida igual en guardar_casa, en la base). */
export const RANGOS = { pisos: [1, 3], techoEstilo: [0, 2], material: [0, 3], pared: [0, 11], techo: [0, 11], puerta: [0, 11], marco: [0, 11], ventana: [0, 3], jardin: [0, 5], puertaEstilo: [0, 3], paredBaja: [0, 12], neonColor: [0, 11], decoracion: [0, 5] } as const;
export const BOOLEANOS = ['balcon', 'toldo', 'neon', 'luz', 'persianas', 'macetas', 'enredadera', 'chimenea', 'placa', 'porche', 'cerca'] as const;

/** Lee un diseño guardado sin confiar en su forma (valores fuera de rango vuelven al inicial). */
export function leerDiseno(v: unknown): DisenoCasa {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const d = { ...DISENO_INICIAL } as Record<string, number | boolean>;
  for (const [k, [a, b]] of Object.entries(RANGOS)) { const x = o[k]; if (Number.isInteger(x) && (x as number) >= a && (x as number) <= b) d[k] = x as number; }
  for (const k of BOOLEANOS) if (typeof o[k] === 'boolean') d[k] = o[k] as boolean;
  return d as unknown as DisenoCasa;
}

// ── Pintura ────────────────────────────────────────────────────────
const rgba = (r: number, g: number, b: number, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const hex = (h: string) => rgba(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const mult = (c: number, f: number) => rgba(Math.min(255, (c & 255) * f), Math.min(255, ((c >>> 8) & 255) * f), Math.min(255, ((c >>> 16) & 255) * f), c >>> 24);
const col = (i: number) => hex(COLORES_CASA[i][0]);
const NEGRO = 0xff1a1212 >>> 0;
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function lienzo(h: number) {
  const t = new Uint32Array(T * h);
  const px = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < T && y < h) t[(y | 0) * T + (x | 0)] = c; };
  const rect = (x: number, y: number, w: number, hh: number, c: number) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) px(i, j, c); };
  return { t, h, px, rect };
}
type L = ReturnType<typeof lienzo>;

/** Alto del techo en pixeles (y en unidades: /64). */
const alturaTecho = (d: DisenoCasa) => (d.techoEstilo === 1 ? 44 : d.techoEstilo === 2 ? 20 : 26);
/** Alto total de la casita en unidades del mundo. */
export const alturaCasa = (d: DisenoCasa) => d.pisos + alturaTecho(d) / T;

/** Material del muro en un tramo de 64 px de alto que empieza en y0. */
function material(L: L, d: DisenoCasa, y0: number, semilla: number, baja = false) {
  const c = col(baja && d.paredBaja < 12 ? d.paredBaja : d.pared), r = rnd(semilla);
  L.rect(0, y0, T, T, c);
  if (d.material === 0) for (let y = y0 + 5; y < y0 + T; y += 6) L.rect(0, y, T, 1, mult(c, 0.8)); // tablas
  else if (d.material === 1) for (let f = 0; f < 11; f++) { // ladrillo
    const y = y0 + f * 6; L.rect(0, y, T, 1, mult(c, 0.7));
    for (let x = (f % 2) * 6; x < T; x += 12) L.rect(x, y, 1, 6, mult(c, 0.7));
  } else if (d.material === 2) for (let k = 0; k < 22; k++) { // piedra
    const x = (r() * 58) | 0, y = y0 + ((r() * 58) | 0), w = 6 + ((r() * 8) | 0), h = 4 + ((r() * 5) | 0);
    L.rect(x, y, w, h, mult(c, 0.86 + r() * 0.2)); L.rect(x, y + h, w, 1, mult(c, 0.62));
  } else for (let k = 0; k < 120; k++) L.px((r() * T) | 0, y0 + ((r() * T) | 0), mult(c, 0.93)); // liso
}
function ventana(L: L, d: DisenoCasa, cx: number, cy: number) {
  const marco = col(d.marco), vidrio = d.luz ? hex('#ffcf6e') : hex('#1e2a44'), brillo = d.luz ? hex('#fff1c4') : hex('#4f86ee');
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
  const p = col(d.puerta), vidrio = d.luz ? hex('#ffcf6e') : hex('#1e2a44');
  L.rect(20, y0 + 28, 24, 36, NEGRO); L.rect(22, y0 + 30, 20, 34, p);
  if (!cristal && d.puertaEstilo === 3) for (let y = 0; y < 10; y++) for (let x = 0; x < 24; x++) { // arco
    const dx = x - 11.5, dy = 10 - y; if (dx * dx + dy * dy > 144) L.px(20 + x, y0 + 28 + y, col(d.paredBaja < 12 ? d.paredBaja : d.pared)); else if (dx * dx + dy * dy > 100) L.px(20 + x, y0 + 28 + y, NEGRO);
  }
  if (cristal || d.puertaEstilo === 2) { L.rect(25, y0 + 33, 14, 18, vidrio); L.rect(31, y0 + 33, 2, 18, p); L.rect(25, y0 + 41, 14, 1, p); }
  else if (d.puertaEstilo === 0) for (let y = y0 + 34; y < y0 + 60; y += 8) L.rect(25, y, 14, 5, mult(p, 0.78));
  else if (d.puertaEstilo === 1) L.rect(22, y0 + 30, 1, 34, mult(p, 1.2));
  else L.rect(26, y0 + 36, 12, 1, mult(p, 0.7));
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

/** Techo de una cara. `forma`: 'izq' sube hacia la derecha, 'der' baja hacia la derecha (dos aguas, frente y atrás). */
function techo(L: L, d: DisenoCasa, forma: 'izq' | 'der' | 'recto') {
  const H = alturaTecho(d), c = col(d.techo);
  if (d.techoEstilo === 2) { // azotea: barandal con huecos
    L.rect(0, H - 6, T, 6, mult(col(d.pared), 0.9)); L.rect(0, H - 7, T, 1, mult(c, 0.6));
    L.rect(0, 0, T, 3, c); for (let x = 0; x < T; x += 8) L.rect(x, 0, 3, H - 6, c);
    return;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < T; x++) {
    if (d.techoEstilo === 1 && forma !== 'recto') { // dos aguas: triángulo (el pico está entre las dos celdas)
      const desde = forma === 'izq' ? T - 1 - x : x; // distancia al pico
      if (y < (desde / T) * H) continue;
    }
    const fila = (y / 4) | 0, teja = ((x + (fila % 2) * 4) / 8) | 0;
    L.t[y * T + x] = mult(c, y % 4 === 3 ? 0.62 : 0.85 + 0.15 * ((teja + fila) % 2));
  }
  L.rect(0, H - 2, T, 2, mult(c, 0.45)); // alero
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
function placa(izq: L, der: L, d: DisenoCasa, y0: number, texto: string) {
  const s = texto.toLowerCase().slice(0, 25), e = s.length <= 14 ? 2 : 1; // letras al doble si el nombre cabe
  const w = s.length * 4 * e + 4, h = 5 * e + 4, x0 = Math.max(0, ((128 - w) / 2) | 0), yb = y0 + (e === 2 ? 2 : 5);
  const fondo = hex('#1a0e20'), borde = col(d.marco), letra = d.luz ? hex('#ffcf6e') : hex('#e8e0d0');
  const pon = (x: number, y: number, c: number) => (x < T ? izq : der).px(x % T, y, c);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pon(x0 + x, yb + y, y === 0 || y === h - 1 || x === 0 || x === w - 1 ? borde : fondo);
  [...s].forEach((ch, i) => { const g = LETRAS[ch]; if (g) for (let k = 0; k < 15; k++) if (g[k] === '1')
    for (let v = 0; v < e; v++) for (let u = 0; u < e; u++) pon(x0 + 2 + i * 4 * e + (k % 3) * e + u, yb + 2 + ((k / 3) | 0) * e + v, letra); });
}

export type Cara = { tex: Tex; th: number };
/**
 * Las caras de una casita, ya vistas "de izquierda a derecha" por quien las mira de frente:
 * frente (sur) izq/der, atrás (norte) izq/der y costados.
 */
export function texturasCasa(d: DisenoCasa, usuario = '', avatar: string | null = null): { frenteIzq: Cara; frenteDer: Cara; atrasIzq: Cara; atrasDer: Cara; lado: Cara; ladoFondo: Cara; h: number } {
  const RH = alturaTecho(d), th = RH + d.pisos * T;
  const cara = (tipo: 'fi' | 'fd' | 'ai' | 'ad' | 'l' | 'l2', semilla: number): Cara => {
    const L = lienzo(th);
    techo(L, d, tipo === 'l' || tipo === 'l2' ? 'recto' : tipo === 'fi' || tipo === 'ai' ? 'izq' : 'der');
    for (let n = 0; n < d.pisos; n++) {
      const y0 = RH + (d.pisos - 1 - n) * T; // n = 0 es la planta baja (abajo)
      material(L, d, y0, semilla * 7 + n, n === 0);
      if (n > 0) L.rect(0, y0 + T - 3, T, 3, col(d.marco)); // cornisa entre pisos
      if (n === d.pisos - 1 && d.neon) { const ne = col(d.neonColor); L.rect(0, y0, T, 3, ne); L.rect(0, y0 + 1, T, 1, mult(ne, 1.6)); L.rect(0, y0 + 3, T, 2, mult(ne, 0.5)); }
      if (tipo === 'fi' && n === 0) { puerta(L, d, y0); if (d.toldo) toldo(L, d, y0); }
      else if (tipo === 'fi' && d.balcon) puerta(L, d, y0, true);
      else if (tipo === 'ai' || tipo === 'ad') { if (n > 0 || tipo === 'ad') ventana(L, d, 32, y0 + 30); }
      else if (tipo === 'l' && n === d.pisos - 1 && avatar && /^[0-9a-f]{256}$/.test(avatar)) logo(L, d, y0, avatar); // tu avatar en el costado
      else ventana(L, d, 32, y0 + 30);
      if (n > 0 && d.balcon && (tipo === 'fi' || tipo === 'fd')) balcon(L, d, y0);
      if (n === 0 && d.porche && (tipo === 'fi' || tipo === 'fd')) { // porche: columnas en las orillas y viga
        const xc = tipo === 'fi' ? 2 : T - 7; L.rect(xc, y0 + 14, 5, 50, col(d.marco)); L.rect(xc - 1, y0 + 14, 7, 2, mult(col(d.marco), 0.7)); L.rect(0, y0 + 12, T, 3, mult(col(d.marco), 0.8));
      }
    }
    if (d.enredadera) { // enredadera que baja por la orilla del muro
      const r = rnd(semilla * 13), x0 = tipo === 'fd' || tipo === 'ad' ? T - 12 : 0;
      for (let k = 0; k < 7; k++) { const x = x0 + ((r() * 12) | 0); let y = RH + ((r() * 8) | 0); const largo = 20 + r() * (th - RH - 24);
        for (let j = 0; j < largo; j++, y++) { L.px(x + (((j / 6) | 0) % 2), y, hex(j % 5 ? '#2a9d8f' : '#3ddc97')); if (j % 7 === 3) L.px(x + 2, y, hex('#3ddc97')); } }
    }
    if (d.chimenea && tipo === 'l') { // chimenea de ladrillo en el techo, con humo
      const roja = hex('#8a3a2a'); L.rect(40, 4, 12, RH - 4, roja); L.rect(38, 2, 16, 4, mult(roja, 0.7));
      for (let y = 8; y < RH - 2; y += 5) L.rect(40, y, 12, 1, mult(roja, 0.7));
      for (const [x, y, rr] of [[46, 0, 2], [49, -1, 1]] as const) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (y + j >= 0) L.px(x + i, y + j, hex('#8a8aa3'));
    }
    L.rect(0, th - 4, T, 4, mult(col(d.pared), 0.5)); // zócalo
    return { tex: L.t, th };
  };
  const fi = cara('fi', 1), fd = cara('fd', 2);
  if (d.placa && usuario) {
    const envolver = (c: Cara): L => ({ t: c.tex as L["t"], h: c.th, px: (x, y, v) => { if (x >= 0 && y >= 0 && x < T && y < c.th) c.tex[(y | 0) * T + (x | 0)] = v; }, rect: () => {} });
    placa(envolver(fi), envolver(fd), d, RH + (d.pisos - 1) * T, usuario);
  }
  return { frenteIzq: fi, frenteDer: fd, atrasIzq: cara('ai', 3), atrasDer: cara('ad', 4), lado: cara('l', 5), ladoFondo: cara('l2', 6), h: alturaCasa(d) };
}

// ── Sprites del jardín ─────────────────────────────────────────────
function sprite() { const L = lienzo(T); return L; }
/** Buzón con el nombre (sprite frente a cada casita). */
export function buzon(d: DisenoCasa): Tex {
  const { t, rect } = sprite();
  const c = col(d.puerta);
  rect(30, 40, 4, 24, NEGRO);
  rect(22, 26, 20, 15, c); rect(22, 26, 20, 2, mult(c, 1.25)); rect(24, 31, 16, 2, mult(c, 0.55));
  rect(42, 22, 2, 10, hex('#e63946')); rect(42, 22, 6, 4, hex('#e63946'));
  return t;
}
/** Cerca de madera blanca al frente del jardín (un tramo de una celda). */
export function cerca(d: DisenoCasa): Tex {
  const { t, rect } = sprite(); const c = col(d.marco === 8 ? 11 : d.marco);
  for (let x = 2; x < T; x += 8) { rect(x, 40, 5, 24, c); rect(x + 1, 38, 3, 2, c); }
  rect(0, 46, T, 3, mult(c, 0.85)); rect(0, 56, T, 3, mult(c, 0.85));
  return t;
}
/** Decoración extra junto a la casita: banca, bicicleta, fogata, perrito o gato. */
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
  return null;
}
