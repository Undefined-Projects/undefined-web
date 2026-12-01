/**
 * Avatares de pixel art 16×16.
 * Formato: 256 caracteres hex, fila por fila; cada uno es un índice de PALETA ("0" = transparente).
 * ⚠️ No cambies el orden de la paleta: los avatares guardados apuntan a estos índices.
 */
export const TAM = 16;
export const PALETA = [
  null,      // 0 transparente
  '#0F0C2A', // 1 tinta
  '#FFFFFF', // 2 blanco
  '#8A8AA3', // 3 gris
  '#E8457E', // 4 rosa Undefined
  '#FF8DB4', // 5 rosa claro
  '#6A2F9A', // 6 violeta
  '#3E7FC1', // 7 azul
  '#2E3F9E', // 8 índigo
  '#FFD166', // 9 amarillo
  '#F4A261', // a naranja
  '#E63946', // b rojo
  '#2A9D8F', // c turquesa
  '#8AC926', // d verde
  '#F1C27D', // e piel clara
  '#8D5524', // f piel oscura
] as const;

export const VACIO = '0'.repeat(TAM * TAM);
export const esAvatar = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{256}$/.test(v);

/** Genera un avatar simétrico al azar (tipo "space invader"). */
export function aleatorio(): string {
  const r = (n: number) => Math.floor(Math.random() * n);
  const colores = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const a = colores[r(colores.length)];
  let b = colores[r(colores.length)];
  while (b === a) b = colores[r(colores.length)];
  const px = Array<number>(TAM * TAM).fill(0);
  for (let y = 2; y < 14; y++) {
    for (let x = 2; x < 8; x++) {
      const v = Math.random();
      const c = v < 0.45 ? a : v < 0.58 ? b : 0;
      px[y * TAM + x] = c;
      px[y * TAM + (TAM - 1 - x)] = c;
    }
  }
  // Ojos
  const ey = 5 + r(3), ex = 4 + r(2);
  for (const x of [ex, TAM - 1 - ex]) { px[ey * TAM + x] = 2; px[(ey + 1) * TAM + x] = 1; }
  return px.map((c) => c.toString(16)).join('');
}
