/**
 * Texturas del faro perdido, generadas en código (64×64) con la paleta del sitio.
 * Formato: Uint32Array en orden de ImageData (0xAABBGGRR, little-endian).
 */
export const T = 64;
export type Tex = Uint32Array;

export const rgba = (r: number, g: number, b: number, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const hex = (h: string, a = 255) => rgba(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a);
export function mult(c: number, f: number) {
  const r = Math.min(255, (c & 255) * f), g = Math.min(255, ((c >>> 8) & 255) * f), b = Math.min(255, ((c >>> 16) & 255) * f);
  return rgba(r | 0, g | 0, b | 0, c >>> 24);
}
const mezcla = (a: number, b: number, t: number) => rgba(
  ((a & 255) * (1 - t) + (b & 255) * t) | 0, (((a >>> 8) & 255) * (1 - t) + ((b >>> 8) & 255) * t) | 0, (((a >>> 16) & 255) * (1 - t) + ((b >>> 16) & 255) * t) | 0, 255,
);

// Paleta (globals.css) + tonos de tormenta
const P = {
  screen: hex('#0a070c'), screen2: hex('#120a16'), screen3: hex('#1a0e20'),
  phos: hex('#fa39ba'), phosHi: hex('#ffd3ee'), phosDim: hex('#b0559b'), phosOsc: hex('#5a1a4c'),
  violet: hex('#a32198'), violetOsc: hex('#3a1240'), uv: hex('#d946ef'),
  blue: hex('#21498e'), blueHi: hex('#4f86ee'), blueOsc: hex('#141f3d'),
  clorofila: hex('#3ddc97'), white: hex('#ffffff'),
  piedra: hex('#3a3248'), piedraOsc: hex('#221c2e'), piedraClara: hex('#5a4f6a'),
  roca: hex('#2a2433'), rocaOsc: hex('#17131e'),
  madera: hex('#4a2c2a'), maderaOsc: hex('#2a1717'), maderaClara: hex('#6b4038'),
  ambar: hex('#ffcf6e'), ambarOsc: hex('#b07a2a'), papel: hex('#d8c9b0'),
};

/** Pseudoaleatorio con semilla: las texturas salen siempre iguales. */
export function rnd(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function lienzo(fondo: number, transparente = false) {
  const t = new Uint32Array(T * T).fill(transparente ? 0 : fondo);
  const px = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < T && y < T) t[(y | 0) * T + (x | 0)] = c; };
  const rect = (x: number, y: number, w: number, h: number, c: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c); };
  const borde = (x: number, y: number, w: number, h: number, c: number) => { rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c); };
  return { t, px, rect, borde };
}
function rayas(t: Tex, f = 0.82) { for (let y = 0; y < T; y += 3) for (let x = 0; x < T; x++) if (t[y * T + x] >>> 24) t[y * T + x] = mult(t[y * T + x], f); }
function ruido(t: Tex, seed: number, amp = 0.12) {
  const r = rnd(seed);
  for (let i = 0; i < t.length; i++) if (t[i] >>> 24) t[i] = mult(t[i], 1 - amp + r() * amp * 2);
}

// ── Muros ───────────────────────────────────────────────────────────
/** Muro exterior del faro: sillares de piedra con una banda de fósforo (las franjas de un faro). */
function faro() {
  const { t, rect } = lienzo(P.piedraOsc);
  for (let fila = 0; fila < 8; fila++) {
    const off = fila % 2 ? 10 : 0;
    for (let col = -1; col < 4; col++) rect(col * 20 + off + 1, fila * 8 + 1, 18, 6, fila >= 3 && fila <= 4 ? P.phosOsc : P.piedra);
  }
  rect(0, 24, T, 1, P.phos); rect(0, 39, T, 1, P.phos);
  ruido(t, 5); rayas(t);
  // Escurrimientos de agua
  const r = rnd(9);
  for (let k = 0; k < 7; k++) { const x = (r() * T) | 0, y0 = (r() * 20) | 0; for (let y = y0; y < y0 + 10 + r() * 30; y++) t[(y & 63) * T + x] = mult(t[(y & 63) * T + x], 0.7); }
  return t;
}
/** Muro interior: piedra encalada arriba y zócalo de madera abajo. */
function interior() {
  const { t, rect } = lienzo(P.piedra);
  rect(0, 40, T, 24, P.madera);
  for (let x = 0; x < T; x += 8) rect(x, 40, 1, 24, P.maderaOsc);
  rect(0, 40, T, 2, P.maderaClara);
  rect(0, 38, T, 2, P.phosOsc);
  ruido(t, 13, 0.1); rayas(t);
  return t;
}
/** Ventana: marco de madera y la tormenta afuera (se ilumina con los relámpagos). */
function ventana() {
  const { t, rect, borde } = lienzo(P.piedra);
  rect(12, 8, 40, 40, P.blueOsc);
  for (let y = 8; y < 48; y++) for (let x = 12; x < 52; x++) {
    const k = (y - 8) / 40;
    t[y * T + x] = mezcla(hex('#1a1430'), hex('#0b1024'), k);
    if (y > 32 && Math.sin(x * 0.7 + y * 1.3) > 0.85) t[y * T + x] = hex('#3a2a5a');
  }
  const r = rnd(21);
  for (let k = 0; k < 28; k++) { const x = 12 + ((r() * 40) | 0), y = 8 + ((r() * 36) | 0); for (let j = 0; j < 4; j++) t[(y + j) * T + x + (j >> 1)] = hex('#5a6a9a'); }
  borde(11, 7, 42, 42, P.maderaClara); borde(10, 6, 44, 44, P.maderaOsc);
  rect(31, 8, 2, 40, P.madera); rect(12, 27, 40, 2, P.madera);
  rect(8, 50, 48, 4, P.maderaClara);
  rayas(t);
  return t;
}
/** Peñasco: roca oscura con vetas y brillo húmedo. */
function penasco() {
  const { t } = lienzo(P.roca);
  const r = rnd(33);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const n = Math.sin(x * 0.21 + Math.sin(y * 0.13) * 3) + Math.sin(y * 0.29 + x * 0.05) + r() * 0.6;
    t[y * T + x] = n > 1.2 ? P.piedraClara : n > 0.3 ? P.roca : P.rocaOsc;
    if (n > 1.75) t[y * T + x] = hex('#7a6f9a');
  }
  rayas(t, 0.85);
  return t;
}
/** Escalera de caracol vista de lado. */
function escalera() {
  const { t, rect } = lienzo(P.piedraOsc);
  rect(28, 0, 8, T, P.maderaOsc);
  for (let y = 0; y < T; y += 8) {
    const x = (y / 8) % 2 ? 4 : 30;
    rect(x, y + 2, 30, 4, P.madera); rect(x, y + 2, 30, 1, P.maderaClara);
  }
  rect(0, 0, 2, T, P.phosDim); rect(T - 2, 0, 2, T, P.phosDim);
  rayas(t);
  return t;
}

// ── Suelos y techo ──────────────────────────────────────────────────
function pisoFaro() {
  const { t, rect } = lienzo(P.piedraOsc);
  for (let y = 0; y < T; y += 16) for (let x = 0; x < T; x += 16) rect(x + 1, y + 1, 14, 14, ((x + y) / 16) % 2 ? P.piedra : hex('#2c2539'));
  ruido(t, 41, 0.08);
  return t;
}
function rocaSuelo() {
  const { t } = lienzo(P.roca);
  const r = rnd(55);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const n = Math.sin(x * 0.3 + Math.cos(y * 0.2) * 2) + Math.cos(y * 0.25 - x * 0.1) + r() * 0.5;
    t[y * T + x] = n > 1.1 ? hex('#3a3346') : n > -0.4 ? P.roca : P.rocaOsc;
    if (n > 1.7) t[y * T + x] = hex('#4a4a6a'); // charcos que reflejan
  }
  return t;
}
function muelle() {
  const { t, rect } = lienzo(P.maderaOsc);
  for (let x = 0; x < T; x += 16) { rect(x + 1, 0, 14, T, P.madera); rect(x + 1, 0, 1, T, P.maderaClara); }
  for (let y = 0; y < T; y += 32) for (let x = 0; x < T; x += 16) { rect(x + 4, y + 6, 2, 2, hex('#888098')); rect(x + 11, y + 6, 2, 2, hex('#888098')); }
  ruido(t, 61, 0.1);
  return t;
}
function techo() {
  const { t, rect } = lienzo(hex('#120d16'));
  for (let x = 0; x < T; x += 16) rect(x, 0, 6, T, P.maderaOsc);
  ruido(t, 71, 0.1);
  return t;
}

/** Cielo de tormenta: panorama de 512×96 que da la vuelta completa (nubes en capas). */
export const CIELO_W = 512;
export const CIELO_H = 96;
function cielo() {
  const t = new Uint32Array(CIELO_W * CIELO_H);
  const r = rnd(101);
  // Ruido de valor periódico (se repite horizontalmente para que el panorama cierre).
  const capa = (escala: number) => {
    const n = Math.ceil(CIELO_W / escala), m = Math.ceil(CIELO_H / escala) + 2;
    const g = Array.from({ length: m }, () => Array.from({ length: n }, () => r()));
    return (x: number, y: number) => {
      const gx = x / escala, gy = y / escala, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const s = (v: number) => v * v * (3 - 2 * v);
      const a = g[y0][x0 % n], b = g[y0][(x0 + 1) % n], c = g[y0 + 1][x0 % n], d = g[y0 + 1][(x0 + 1) % n];
      return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
    };
  };
  const c1 = capa(64), c2 = capa(24), c3 = capa(8);
  const alto = hex('#07050e'), medio = hex('#1c1432'), bajo = hex('#2e2246');
  for (let y = 0; y < CIELO_H; y++) for (let x = 0; x < CIELO_W; x++) {
    const k = y / CIELO_H; // 0 arriba → 1 horizonte
    let c = k < 0.6 ? mezcla(alto, medio, k / 0.6) : mezcla(medio, bajo, (k - 0.6) / 0.4);
    const n = c1(x, y) * 0.55 + c2(x, y) * 0.3 + c3(x, y) * 0.15;
    c = mult(c, 0.55 + n * 0.9);
    if (n > 0.68) c = mezcla(c, hex('#4a3a6e'), (n - 0.68) * 2);
    t[y * CIELO_W + x] = c;
  }
  return t;
}

// ── Sprites (con transparencia) ─────────────────────────────────────
/** Chispa de luz: brasa ámbar con halo rosa. */
function chispa() {
  const { t } = lienzo(0, true);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const d = Math.hypot(x - 32, y - 32);
    if (d < 6) t[y * T + x] = P.white;
    else if (d < 11) t[y * T + x] = P.ambar;
    else if (d < 16) t[y * T + x] = P.phos;
    else if (d < 22 && (x + y) % 2 && Math.abs(x - 32) * Math.abs(y - 32) < 30) t[y * T + x] = P.phosHi;
  }
  return t;
}
/** Mueble genérico: patas y tablero. */
function mesa(rect: (x: number, y: number, w: number, h: number, c: number) => void) {
  rect(10, 40, 44, 5, P.maderaClara); rect(10, 45, 44, 3, P.madera);
  rect(13, 48, 4, 16, P.maderaOsc); rect(47, 48, 4, 16, P.maderaOsc);
}
function bitacora() {
  const { t, rect } = lienzo(0, true);
  mesa(rect);
  rect(18, 28, 28, 12, P.papel); rect(31, 28, 2, 12, P.maderaOsc);
  for (let y = 31; y < 39; y += 2) { rect(20, y, 9, 1, hex('#5a4a3a')); rect(35, y, 9, 1, hex('#5a4a3a')); }
  rect(46, 24, 3, 16, P.ambar); rect(45, 22, 5, 3, P.white); // vela
  return t;
}
function radio() {
  const { t, rect, borde } = lienzo(0, true);
  mesa(rect);
  rect(14, 16, 36, 24, P.maderaOsc); borde(14, 16, 36, 24, P.madera);
  rect(18, 20, 16, 10, hex('#0b2018')); rect(19, 24, 14, 1, P.clorofila); rect(24, 21, 1, 8, P.clorofila);
  rect(38, 20, 8, 8, P.piedraClara); rect(40, 22, 4, 4, P.screen);
  rect(38, 31, 3, 3, P.phos); rect(43, 31, 3, 3, P.ambar);
  rect(30, 4, 1, 12, P.piedraClara); rect(29, 3, 3, 2, P.phos); // antena
  return t;
}
function carta() {
  const { t, rect } = lienzo(0, true);
  mesa(rect);
  rect(12, 30, 40, 10, hex('#bfae8c'));
  for (let x = 14; x < 50; x += 6) rect(x, 30, 1, 10, hex('#9a8a6a'));
  rect(22, 33, 10, 3, P.blue); rect(36, 32, 4, 4, P.phos); // isla marcada
  rect(30, 18, 2, 12, P.ambarOsc); rect(27, 16, 8, 3, P.ambar); // compás
  return t;
}
function registro() {
  const { t, rect } = lienzo(0, true);
  rect(28, 34, 8, 30, P.maderaOsc); rect(22, 60, 20, 4, P.madera); // atril
  rect(16, 22, 32, 14, P.papel); rect(31, 22, 2, 14, P.madera);
  for (let y = 25; y < 34; y += 3) { rect(18, y, 11, 1, hex('#5a4a3a')); rect(35, y, 11, 1, P.phosDim); }
  return t;
}
function placa() {
  const { t, rect, borde } = lienzo(0, true);
  rect(30, 36, 4, 28, P.piedraClara);
  rect(12, 10, 40, 28, hex('#5a3a1a')); borde(12, 10, 40, 28, P.ambar); borde(14, 12, 36, 24, P.ambarOsc);
  for (let y = 16; y < 32; y += 4) rect(18, y, 28 - ((y * 7) % 10), 2, P.ambar);
  return t;
}
function letrero() {
  const { t, rect, borde } = lienzo(0, true);
  rect(30, 30, 4, 34, P.madera);
  rect(6, 12, 52, 20, P.screen3); borde(6, 12, 52, 20, P.phos); borde(8, 14, 48, 16, P.phosOsc);
  // "@" pixel y una cámara
  rect(12, 18, 8, 8, P.phos); rect(14, 20, 4, 4, P.screen3); rect(16, 21, 2, 2, P.phos);
  rect(26, 18, 26, 2, P.phosHi); rect(26, 22, 20, 2, P.phosDim); rect(26, 26, 24, 2, P.phosDim);
  return t;
}
function tablero() {
  const { t, rect, borde } = lienzo(0, true);
  rect(8, 8, 48, 34, P.maderaOsc); borde(8, 8, 48, 34, P.maderaClara);
  const cs = [P.phos, P.blueHi, P.uv, P.clorofila, P.ambar, P.phosHi];
  for (let i = 0; i < 6; i++) { const x = 12 + (i % 3) * 14, y = 12 + Math.floor(i / 3) * 14; rect(x, y, 11, 11, P.screen3); rect(x + 3, y + 2, 5, 5, cs[i]); rect(x + 2, y + 7, 7, 3, cs[i]); }
  rect(30, 42, 4, 22, P.madera);
  return t;
}

/** Retrato de la tripulación: marco con el avatar 16×16 de la persona (o una silueta). */
export function retrato(avatar: string | null, paleta: readonly (string | null)[]) {
  const { t, rect, borde } = lienzo(0, true);
  rect(12, 8, 40, 44, P.screen3);
  borde(10, 6, 44, 48, P.ambarOsc); borde(11, 7, 42, 46, P.ambar); borde(12, 8, 40, 44, P.maderaOsc);
  if (avatar && /^[0-9a-f]{256}$/.test(avatar)) {
    for (let i = 0; i < 256; i++) {
      const c = paleta[parseInt(avatar[i], 16)];
      if (c) rect(16 + (i % 16) * 2, 14 + Math.floor(i / 16) * 2, 2, 2, hex(c));
    }
  } else {
    rect(26, 16, 12, 12, P.piedraClara); rect(20, 30, 24, 18, P.piedraClara); // silueta
  }
  rayas(t, 0.85);
  return t;
}

/** Retrato de pie (isla de la Comunidad): el avatar 16×16 en un marco sobre un poste. */
export function retratoPoste(avatar: string | null, paleta: readonly (string | null)[]) {
  const { t, rect, borde } = lienzo(0, true);
  rect(30, 40, 4, 22, P.maderaOsc); rect(31, 40, 1, 22, P.madera);
  rect(22, 60, 20, 4, P.piedraClara);
  rect(14, 2, 36, 38, P.screen3);
  borde(12, 0, 40, 42, P.phosOsc); borde(13, 1, 38, 40, P.phos); borde(14, 2, 36, 38, P.screen);
  if (avatar && /^[0-9a-f]{256}$/.test(avatar)) {
    for (let i = 0; i < 256; i++) {
      const c = paleta[parseInt(avatar[i], 16)];
      if (c) rect(16 + (i % 16) * 2, 5 + Math.floor(i / 16) * 2, 2, 2, hex(c));
    }
  } else {
    rect(27, 9, 10, 10, P.piedraClara); rect(21, 22, 22, 14, P.piedraClara); // silueta
  }
  return t;
}
/** Calles y jardines del Barrio: pasto oscuro con briznas y algunas piedras. */
function barrio() {
  const { t } = lienzo(hex('#1f3a2e'));
  const r = rnd(97);
  for (let i = 0; i < 260; i++) { const x = (r() * T) | 0, y = (r() * T) | 0; t[y * T + x] = r() < 0.5 ? hex('#2a4f3c') : hex('#173026'); }
  for (let i = 0; i < 5; i++) { const x = (r() * 56) | 0, y = (r() * 58) | 0; for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) t[(y + j) * T + x + k] = hex('#3a3248'); }
  return t;
}
/** Plaza de la Comunidad: losas con juntas azules. */
function plazaCom() {
  const { t, rect } = lienzo(hex('#231f36'));
  for (let y = 0; y < T; y += 32) for (let x = 0; x < T; x += 32) { rect(x, y, 32, 1, P.blueOsc); rect(x, y, 1, 32, P.blueOsc); }
  ruido(t, 91, 0.1);
  return t;
}

/** Linterna en la punta del faro: cristales con marco; encendida brilla en ámbar y blanco. */
function linterna(encendida: boolean) {
  const { t, rect } = lienzo(P.screen);
  rect(0, 0, T, 6, P.piedraOsc); // cúpula
  rect(0, 6, T, 2, P.phos);
  for (let y = 8; y < 52; y++) for (let x = 0; x < T; x++) {
    const marco = x % 16 < 2;
    if (marco) { t[y * T + x] = P.screen3; continue; }
    if (encendida) {
      const d = Math.abs(y - 30) / 22;
      t[y * T + x] = mezcla(P.white, P.ambar, Math.min(1, d * 1.4));
    } else t[y * T + x] = mezcla(hex('#1a1430'), hex('#2a2048'), ((x * 7 + y * 3) % 11) / 11);
  }
  rect(0, 52, T, 3, P.phosDim); // barandal de la galería
  for (let x = 0; x < T; x += 6) rect(x, 55, 1, 9, P.phosDim);
  rect(0, 62, T, 2, P.piedraClara);
  rayas(t, 0.88);
  return t;
}

// ── Linterna ───────────────────────────────────────────────────────
/** Piso de la linterna: rejilla de hierro con remaches. */
function rejilla(mojada: boolean) {
  const { t, rect } = lienzo(mojada ? hex('#15111e') : hex('#1c1622'));
  for (let i = 0; i < T; i += 8) { rect(i, 0, 2, T, mojada ? hex('#2a2436') : hex('#3a2f3e')); rect(0, i, T, 2, mojada ? hex('#2a2436') : hex('#3a2f3e')); }
  for (let y = 0; y < T; y += 32) for (let x = 0; x < T; x += 32) rect(x + 1, y + 1, 3, 3, P.ambarOsc);
  if (mojada) { const r = rnd(83); for (let k = 0; k < 40; k++) t[((r() * T) | 0) * T + ((r() * T) | 0)] = hex('#4a4a6a'); }
  ruido(t, mojada ? 89 : 87, 0.08);
  return t;
}
/** Cúpula: cobre oscuro con costillas que convergen. */
function cupula() {
  const { t, rect } = lienzo(hex('#1a1014'));
  for (let x = 0; x < T; x += 16) rect(x, 0, 3, T, hex('#3a2418'));
  rect(0, 0, T, 2, hex('#2a1a14'));
  ruido(t, 97, 0.12);
  return t;
}
/** La lámpara del faro: lente de Fresnel sobre un pedestal de latón. `brillo` 0…1 según hacia dónde apunta. */
export function lampara(brillo: number) {
  const { t, rect } = lienzo(0, true);
  rect(22, 50, 20, 14, hex('#6b4a1a')); rect(18, 60, 28, 4, hex('#8a6a2a')); rect(22, 50, 20, 2, P.ambar); // pedestal
  for (let y = 4; y < 50; y++) for (let x = 10; x < 54; x++) {
    const dx = (x - 32) / 22, dy = (y - 27) / 23;
    if (dx * dx + dy * dy > 1) continue;
    const anillo = Math.floor(Math.hypot(dx * 1.1, dy) * 6);
    const centro = 1 - Math.min(1, Math.hypot(dx, dy) * 1.2);
    const base = mezcla(hex('#5a3a1a'), P.ambar, 0.35 + 0.65 * brillo);
    let c = mezcla(base, P.white, Math.max(0, centro * (0.4 + brillo)));
    if (anillo % 2) c = mult(c, 0.78);
    if (Math.abs(dy) < 0.06) c = hex('#3a2418'); // aro central
    t[y * T + x] = c;
  }
  return t;
}
/** Escotilla en el piso con escalera hacia abajo. */
function escotilla() {
  const { t, rect, borde } = lienzo(0, true);
  rect(8, 40, 48, 20, P.screen); borde(8, 40, 48, 20, P.ambar); borde(9, 41, 46, 18, P.ambarOsc);
  for (let y = 44; y < 58; y += 4) rect(18, y, 28, 2, P.madera);
  rect(16, 42, 2, 16, P.maderaClara); rect(46, 42, 2, 16, P.maderaClara);
  rect(26, 20, 12, 16, P.phos); rect(29, 34, 6, 4, P.phos); rect(31, 37, 2, 3, P.phos); // flecha hacia abajo
  rect(24, 32, 16, 2, P.phos); rect(26, 34, 12, 2, P.phos); rect(28, 36, 8, 2, P.phos);
  return t;
}

/** Libro abierto en un atril (Misión y visión). */
function libro() {
  const { t, rect } = lienzo(0, true);
  rect(28, 40, 8, 24, P.maderaOsc); rect(22, 60, 20, 4, P.madera);
  rect(10, 24, 44, 18, P.maderaOsc);
  rect(12, 22, 19, 18, P.papel); rect(33, 22, 19, 18, P.papel); rect(31, 22, 2, 18, P.madera);
  for (let y = 25; y < 38; y += 3) { rect(14, y, 15, 1, hex('#5a4a3a')); rect(35, y, 15, 1, P.phosDim); }
  rect(40, 18, 3, 8, P.phos); // separador
  return t;
}
/** Foto enmarcada del equipo. */
function foto() {
  const { t, rect, borde } = lienzo(0, true);
  rect(30, 40, 4, 24, P.madera);
  rect(8, 10, 48, 32, P.screen3); borde(8, 10, 48, 32, P.ambar); borde(9, 11, 46, 30, P.ambarOsc);
  const cs = [P.phos, P.blueHi, P.clorofila, P.ambar];
  for (let i = 0; i < 4; i++) { const x = 13 + i * 10; rect(x + 2, 17, 6, 6, cs[i]); rect(x, 24, 10, 12, mult(cs[i], 0.7)); }
  return t;
}
/** Banderines de colores (Aliados). */
function banderines() {
  const { t, rect } = lienzo(0, true);
  rect(8, 6, 2, 58, P.madera); rect(54, 6, 2, 58, P.madera);
  rect(8, 10, 48, 1, P.piedraClara);
  const cs = [P.phos, P.blueHi, P.clorofila, P.ambar, P.uv, P.phosHi];
  for (let i = 0; i < 6; i++) {
    const x0 = 11 + i * 7.5;
    for (let j = 0; j < 12; j++) rect((x0 + j * 0.3) | 0, 11 + j, Math.max(1, 7 - ((j * 0.6) | 0)), 1, cs[i]);
  }
  rect(18, 34, 28, 14, P.screen3); rect(20, 36, 24, 2, P.phosHi); rect(20, 40, 16, 2, P.phosDim); rect(20, 44, 20, 2, P.phosDim);
  return t;
}

// ── Isla del HackMeThon ────────────────────────────────────────────
/** Dígitos de 5×7 para grabar el número de cada edición en su pilar. */
const DIGITOS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
};
function grabar(px: (x: number, y: number, c: number) => void, texto: string, x0: number, y0: number, esc: number, c: number) {
  let x = x0;
  for (const ch of texto) {
    const g = DIGITOS[ch];
    g.forEach((fila, j) => [...fila].forEach((b, i) => { if (b === '1') for (let v = 0; v < esc; v++) for (let u = 0; u < esc; u++) px(x + i * esc + u, y0 + j * esc + v, c); }));
    x += (g[0].length + 1) * esc;
  }
}
/** Cuerpo del pilar: sillares oscuros con una veta de fósforo al centro (como un circuito). */
function pilar() {
  const { t, rect } = lienzo(P.piedraOsc);
  for (let fila = 0; fila < 4; fila++) { const off = fila % 2 ? 8 : 0; for (let col = -1; col < 4; col++) rect(col * 22 + off + 1, fila * 16 + 1, 20, 14, P.piedra); }
  rect(30, 0, 4, T, P.screen); rect(31, 0, 2, T, P.phos);
  for (let y = 6; y < T; y += 16) { rect(22, y, 9, 1, P.phosDim); rect(33, y + 8, 9, 1, P.phosDim); rect(21, y - 1, 2, 3, P.phosHi); rect(41, y + 7, 2, 3, P.phosHi); }
  ruido(t, 71, 0.08); rayas(t, 0.88);
  return t;
}
/** Remate del pilar: el número de la edición en neón. */
function pilarTope(texto: string) {
  const { t, rect, px } = lienzo(P.screen2);
  rect(0, 0, T, 3, P.phos); rect(0, T - 3, T, 3, P.phos); rect(0, 5, T, 1, P.phosOsc); rect(0, T - 6, T, 1, P.phosOsc);
  const ancho = [...texto].reduce((s, ch) => s + (DIGITOS[ch][0].length + 1) * 3, -3);
  const x0 = ((T - ancho) / 2) | 0, y0 = 22;
  grabar((x, y, c) => { px(x - 1, y, P.phosOsc); px(x + 1, y, P.phosOsc); px(x, y - 1, P.phosOsc); px(x, y + 1, P.phosOsc); }, texto, x0, y0, 3, 0); // resplandor
  grabar(px, texto, x0, y0, 3, P.phosHi);
  return t;
}
/** Plaza de la isla: losas de piedra con juntas de fósforo apagado. */
function plaza() {
  const { t, rect } = lienzo(hex('#2c2538'));
  for (let y = 0; y < T; y += 32) for (let x = 0; x < T; x += 32) { rect(x, y, 32, 1, P.phosOsc); rect(x, y, 1, 32, P.phosOsc); }
  ruido(t, 83, 0.1);
  return t;
}
/** Puente: tablones que cruzan de lado a lado (perpendiculares al paso). */
function puente() {
  const { t, rect } = lienzo(P.maderaOsc);
  for (let x = 0; x < T; x += 16) { rect(x + 1, 0, 13, T, P.madera); rect(x + 1, 0, 1, T, P.maderaClara); }
  ruido(t, 67, 0.1);
  return t;
}
/** Pedestal frente al pilar: una placa de bronce sobre piedra, con el número de la edición. */
function pedestal() {
  const { t, rect, borde, px } = lienzo(0, true);
  rect(20, 40, 24, 24, P.piedra); rect(18, 38, 28, 3, P.piedraClara); rect(16, 61, 32, 3, P.piedraClara);
  rect(14, 14, 36, 24, hex('#2a1a12')); borde(14, 14, 36, 24, P.ambar); borde(16, 16, 32, 20, P.ambarOsc);
  grabar(px, '2.0', 21, 19, 2, P.ambar);
  rect(20, 33, 24, 1, P.ambarOsc);
  return t;
}

export function crearTexturas() {
  return {
    paredes: { F: faro(), I: interior(), V: ventana(), R: penasco(), E: escalera(), H: pilar() } as Record<string, Tex>,
    /** Remate de cada pilar, con el número de su edición. */
    pilarTope: { hm2: pilarTope('2.0') } as Record<string, Tex>,
    suelos: { '.': pisoFaro(), r: rocaSuelo(), d: muelle(), h: plaza(), p: puente(), k: plazaCom(), b: barrio() } as Record<string, Tex>,
    techo: techo(),
    cielo: cielo(),
    linterna: linterna(false),
    linternaEncendida: linterna(true),
    rejilla: rejilla(false),
    galeria: rejilla(true),
    cupula: cupula(),
    chispa: chispa(),
    objetos: { bitacora: bitacora(), radio: radio(), carta: carta(), registro: registro(), placa: placa(), letrero: letrero(), tablero: tablero(), escotilla: escotilla(), libro: libro(), foto: foto(), banderines: banderines(), pedestal: pedestal() } as Record<string, Tex>,
  };
}
