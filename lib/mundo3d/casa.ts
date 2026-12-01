/**
 * Las casitas del Barrio (Undefined 3D World): el diseño que guarda cada persona y sus texturas de pixel art.
 * Una casita mide 2×2 celdas; su frente (sur) tiene la puerta a la izquierda y una ventana a la derecha.
 * Las texturas cubren toda la altura del muro: el techo es la franja de arriba.
 * Sin dependencias del navegador: lo usan el motor 3D y el editor de /cuenta (que dibuja la vista previa).
 */
export const T = 64;
export type Tex = Uint32Array;

export type DisenoCasa = { pared: number; techo: number; puerta: number; ventana: number; luz: boolean; jardin: number };
export const COLORES_CASA = [
  ['#e8e0d0', 'Hueso'], ['#fa39ba', 'Rosa'], ['#4f86ee', 'Azul'], ['#3ddc97', 'Verde'],
  ['#ffcf6e', 'Ámbar'], ['#b5523b', 'Ladrillo'], ['#a32198', 'Violeta'], ['#5a4f6a', 'Piedra'],
] as const;
export const VENTANAS = ['Cuadrada', 'Redonda', 'Doble'] as const;
export const JARDINES = ['Nada', 'Flores', 'Arbusto', 'Farol'] as const;
export const DISENO_INICIAL: DisenoCasa = { pared: 0, techo: 5, puerta: 2, ventana: 0, luz: true, jardin: 1 };

/** Lee un diseño guardado sin confiar en su forma (valores fuera de rango vuelven al inicial). */
export function leerDiseno(v: unknown): DisenoCasa {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const n = (k: keyof DisenoCasa, max: number) => (Number.isInteger(o[k]) && (o[k] as number) >= 0 && (o[k] as number) < max ? (o[k] as number) : (DISENO_INICIAL[k] as number));
  return { pared: n('pared', 8), techo: n('techo', 8), puerta: n('puerta', 8), ventana: n('ventana', 3), jardin: n('jardin', 4), luz: typeof o.luz === 'boolean' ? o.luz : true };
}

const rgba = (r: number, g: number, b: number, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const hex = (h: string) => rgba(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const mult = (c: number, f: number) => rgba(Math.min(255, (c & 255) * f), Math.min(255, ((c >>> 8) & 255) * f), Math.min(255, ((c >>> 16) & 255) * f), c >>> 24);
function lienzo(fondo = 0) {
  const t = new Uint32Array(T * T).fill(fondo);
  const px = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < T && y < T) t[(y | 0) * T + (x | 0)] = c; };
  const rect = (x: number, y: number, w: number, h: number, c: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c); };
  return { t, px, rect };
}
const ROOF = 18; // filas de techo (arriba)

/** Muro base: tablas horizontales del color de la pared, con el techo arriba y un zócalo abajo. */
function muro(d: DisenoCasa) {
  const L = lienzo(); const { t, rect } = L;
  const pared = hex(COLORES_CASA[d.pared][0]), techo = hex(COLORES_CASA[d.techo][0]);
  rect(0, ROOF, T, T - ROOF, pared);
  for (let y = ROOF + 5; y < T; y += 6) rect(0, y, T, 1, mult(pared, 0.82)); // tablas
  rect(0, T - 4, T, 4, mult(pared, 0.55)); // zócalo
  // Techo: tejas en franjas escalonadas y alero oscuro
  for (let y = 0; y < ROOF; y++) for (let x = 0; x < T; x++) {
    const fila = (y / 4) | 0, teja = ((x + (fila % 2) * 4) / 8) | 0;
    t[y * T + x] = mult(techo, y % 4 === 3 ? 0.62 : 0.85 + 0.15 * ((teja + fila) % 2));
  }
  rect(0, ROOF - 2, T, 2, mult(techo, 0.45)); rect(0, ROOF, T, 2, mult(pared, 0.5)); // alero y su sombra
  return L;
}
function ventana(L: ReturnType<typeof lienzo>, d: DisenoCasa, cx: number, cy: number) {
  const marco = 0xff2a1a1a >>> 0, vidrio = d.luz ? hex('#ffcf6e') : hex('#1e2a44'), brillo = d.luz ? hex('#fff1c4') : hex('#4f86ee');
  const { rect, px } = L;
  if (d.ventana === 1) { // redonda
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r <= 9) px(cx + x, cy + y, r > 7.5 ? marco : vidrio); }
    rect(cx - 7, cy, 15, 1, marco); rect(cx, cy - 7, 1, 15, marco); px(cx - 4, cy - 4, brillo); px(cx - 3, cy - 4, brillo);
  } else if (d.ventana === 2) { // doble
    for (const dx of [-9, 2]) { rect(cx + dx - 1, cy - 9, 10, 18, marco); rect(cx + dx, cy - 8, 8, 16, vidrio); rect(cx + dx, cy - 1, 8, 1, marco); px(cx + dx + 1, cy - 7, brillo); }
  } else { // cuadrada
    rect(cx - 9, cy - 9, 18, 18, marco); rect(cx - 8, cy - 8, 16, 16, vidrio); rect(cx - 8, cy - 1, 16, 2, marco); rect(cx - 1, cy - 8, 2, 16, marco);
    px(cx - 6, cy - 6, brillo); px(cx - 5, cy - 6, brillo);
  }
  rect(cx - 11, cy + 10, 22, 2, 0xff3a2a2a >>> 0); // repisa
}

/** Texturas de una casita: frente con puerta, frente con ventana, costado y parte de atrás. */
export function texturasCasa(d: DisenoCasa): { puerta: Tex; ventana: Tex; lado: Tex; atras: Tex } {
  const conPuerta = muro(d);
  const p = hex(COLORES_CASA[d.puerta][0]);
  conPuerta.rect(20, 32, 24, 32, 0xff1a1212 >>> 0); conPuerta.rect(22, 34, 20, 30, p);
  for (let y = 38; y < 62; y += 8) conPuerta.rect(25, y, 14, 5, mult(p, 0.78));
  conPuerta.rect(37, 49, 2, 3, hex('#ffcf6e')); // perilla
  conPuerta.rect(18, 29, 28, 3, mult(p, 0.6)); // dintel
  const conVentana = muro(d); ventana(conVentana, d, 32, 40);
  const lado = muro(d); ventana(lado, d, 32, 40);
  const atras = muro(d);
  return { puerta: conPuerta.t, ventana: conVentana.t, lado: lado.t, atras: atras.t };
}

/** Buzón con el nombre (sprite frente a cada casita). */
export function buzon(d: DisenoCasa): Tex {
  const { t, rect } = lienzo();
  const c = hex(COLORES_CASA[d.puerta][0]);
  rect(30, 40, 4, 24, 0xff2a1a1a >>> 0);
  rect(22, 26, 20, 15, c); rect(22, 26, 20, 2, mult(c, 1.25)); rect(24, 31, 16, 2, mult(c, 0.55));
  rect(42, 22, 2, 10, hex('#e63946')); rect(42, 22, 6, 4, hex('#e63946')); // banderita
  return t;
}

/** Decoración del jardín (sprite junto a la casita). */
export function jardin(k: number): Tex | null {
  const { t, rect, px } = lienzo();
  if (k === 1) { // flores
    for (const [x, c] of [[18, '#fa39ba'], [28, '#ffcf6e'], [38, '#4f86ee'], [46, '#ff8db4']] as const) {
      rect(x, 50, 2, 14, hex('#2a9d8f')); rect(x - 3, 46, 8, 5, hex(c)); px(x, 48, hex('#ffffff'));
    }
    rect(12, 60, 40, 4, hex('#3a2a1e'));
  } else if (k === 2) { // arbusto
    for (let y = 0; y < 26; y++) for (let x = 0; x < 40; x++) { const dx = x - 20, dy = y - 14; if (dx * dx / 400 + dy * dy / 196 <= 1) px(12 + x, 38 + y, hex(((x * 7 + y * 3) % 5) ? '#2a9d8f' : '#3ddc97')); }
  } else if (k === 3) { // farol
    rect(31, 22, 3, 42, 0xff2a2a3a >>> 0); rect(26, 14, 13, 10, 0xff2a2a3a >>> 0); rect(28, 16, 9, 6, hex('#ffcf6e')); rect(24, 12, 17, 2, 0xff2a2a3a >>> 0); rect(27, 62, 11, 2, 0xff2a2a3a >>> 0);
  } else return null;
  return t;
}
