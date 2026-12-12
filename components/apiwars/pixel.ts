/** Utilidades de pixel art de Minecraft APIs Wars: ruido determinista, el bot de cada equipo y el mapa de la arena. */

/** Hash entero → [0, 1). Mismo resultado en servidor y navegador. */
export const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const sm = (t: number) => t * t * (3 - 2 * t);
export const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
};
export const fbm = (x: number, y: number, s: number, o = 4) => {
  let v = 0, a = 0.5;
  for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i * 17); x = x * 2.03 + 5.1; y = y * 2.03 + 9.7; a *= 0.5; }
  return v;
};

/** Piezas del bot (8×16 + pico de diamante): [x, y, ancho, alto, color]; "v" es el color del equipo (visor y pecho). */
export const BOT_PIEZAS: [number, number, number, number, string][] = [
  [4, 0, 1, 2, '#8b80b8'], [3, 0, 2, 1, 'v'],
  [1, 2, 6, 6, '#d9d2f5'], [1, 7, 6, 1, '#8b80b8'], [6, 2, 1, 6, '#a69bd4'],
  [2, 4, 4, 2, 'v'], [1, 8, 6, 5, '#8b80b8'], [2, 9, 2, 2, 'v'], [6, 8, 1, 5, '#6c62a0'],
  [1, 13, 2, 3, '#4a4363'], [5, 13, 2, 3, '#4a4363'], [7, 9, 2, 2, '#a69bd4'],
  [9, 4, 1, 6, '#6b4a36'], [7, 3, 5, 1, '#7df9ea'], [7, 4, 1, 1, '#3fd8c8'], [11, 4, 1, 1, '#3fd8c8'],
];

/** Mapa de la arena (16×16) visto desde arriba: piedra en tonos y cuevas oscuras. */
export function mapaArena(): string[] {
  const tonos = ['#5a5276', '#474061', '#6c6489', '#302b46', '#242036', '#1a1626'];
  const celdas: string[] = [];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = fbm(x * 0.22, y * 0.22, 140, 3), h = hash(x, y, 141);
      celdas.push(n > 0.62 ? '#120a20' : tonos[Math.min(tonos.length - 1, (n * 4 + h * 1.5) | 0)]);
    }
  }
  return celdas;
}
