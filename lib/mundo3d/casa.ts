/**
 * Las casitas del Barrio (Undefined 3D World): el diseño que guarda cada persona y sus texturas de pixel art.
 *
 * Una casita ocupa 2×2 celdas y tiene de 1 a 3 pisos. Cada cara del muro es una textura de 64 px de ancho y
 * 64 px por piso + el techo, así que el motor la estira de forma uniforme a toda la altura (piso = 1 unidad).
 * Los pixeles transparentes (alfa 0) se saltan: así se recorta el techo a dos aguas o el barandal de la azotea.
 * Sin dependencias del navegador: lo usan el motor 3D y el editor de /cuenta.
 */
export const T = 64;
export type Tex = Uint32Array;

export type DisenoCasa = {
  pisos: number; techoEstilo: number; material: number;
  pared: number; techo: number; puerta: number; marco: number;
  ventana: number; balcon: boolean; toldo: boolean; neon: boolean; luz: boolean; jardin: number;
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
export const DISENO_INICIAL: DisenoCasa = {
  pisos: 1, techoEstilo: 1, material: 0, pared: 0, techo: 5, puerta: 2, marco: 8,
  ventana: 0, balcon: false, toldo: true, neon: false, luz: true, jardin: 1,
};
/** Rango de cada campo numérico (se valida igual en guardar_casa, en la base). */
export const RANGOS = { pisos: [1, 3], techoEstilo: [0, 2], material: [0, 3], pared: [0, 11], techo: [0, 11], puerta: [0, 11], marco: [0, 11], ventana: [0, 3], jardin: [0, 5] } as const;
const BOOLEANOS = ['balcon', 'toldo', 'neon', 'luz'] as const;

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
function material(L: L, d: DisenoCasa, y0: number, semilla: number) {
  const c = col(d.pared), r = rnd(semilla);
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
}
function puerta(L: L, d: DisenoCasa, y0: number, cristal = false) {
  const p = col(d.puerta);
  L.rect(20, y0 + 28, 24, 36, NEGRO); L.rect(22, y0 + 30, 20, 34, p);
  if (cristal) { L.rect(25, y0 + 33, 14, 18, d.luz ? hex('#ffcf6e') : hex('#1e2a44')); L.rect(31, y0 + 33, 2, 18, p); }
  else for (let y = y0 + 34; y < y0 + 60; y += 8) L.rect(25, y, 14, 5, mult(p, 0.78));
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

export type Cara = { tex: Tex; th: number };
/**
 * Las caras de una casita, ya vistas "de izquierda a derecha" por quien las mira de frente:
 * frente (sur) izq/der, atrás (norte) izq/der y costados.
 */
export function texturasCasa(d: DisenoCasa): { frenteIzq: Cara; frenteDer: Cara; atrasIzq: Cara; atrasDer: Cara; lado: Cara; h: number } {
  const RH = alturaTecho(d), th = RH + d.pisos * T;
  const cara = (tipo: 'fi' | 'fd' | 'ai' | 'ad' | 'l', semilla: number): Cara => {
    const L = lienzo(th);
    techo(L, d, tipo === 'l' ? 'recto' : tipo === 'fi' || tipo === 'ai' ? 'izq' : 'der');
    for (let n = 0; n < d.pisos; n++) {
      const y0 = RH + (d.pisos - 1 - n) * T; // n = 0 es la planta baja (abajo)
      material(L, d, y0, semilla * 7 + n);
      if (n > 0) L.rect(0, y0 + T - 3, T, 3, col(d.marco)); // cornisa entre pisos
      if (n === d.pisos - 1 && d.neon) { L.rect(0, y0, T, 2, mult(col(d.marco), 1.5)); L.rect(0, y0 + 2, T, 1, hex('#ffffff')); }
      if (tipo === 'fi' && n === 0) { puerta(L, d, y0); if (d.toldo) toldo(L, d, y0); }
      else if (tipo === 'fi' && d.balcon) puerta(L, d, y0, true);
      else if (tipo === 'ai' || tipo === 'ad') { if (n > 0 || tipo === 'ad') ventana(L, d, 32, y0 + 30); }
      else ventana(L, d, 32, y0 + 30);
      if (n > 0 && d.balcon && (tipo === 'fi' || tipo === 'fd')) balcon(L, d, y0);
    }
    L.rect(0, th - 4, T, 4, mult(col(d.pared), 0.5)); // zócalo
    return { tex: L.t, th };
  };
  return { frenteIzq: cara('fi', 1), frenteDer: cara('fd', 2), atrasIzq: cara('ai', 3), atrasDer: cara('ad', 4), lado: cara('l', 5), h: alturaCasa(d) };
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
