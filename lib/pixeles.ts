/**
 * Convierte una cuadrícula 16×16 (un carácter por pixel, índice de paleta) en un trazo SVG por color,
 * juntando los pixeles contiguos de cada fila. Mucho más ligero que un <rect> por pixel.
 */
export function trazosPixel(datos: string, paleta: readonly (string | null)[], lado = 16, base = 16): { color: string; d: string }[] {
  const porColor = new Map<string, string[]>();
  for (let y = 0; y < lado; y++) {
    let x = 0;
    while (x < lado) {
      const k = parseInt(datos[y * lado + x], base);
      let fin = x + 1;
      while (fin < lado && datos[y * lado + fin] === datos[y * lado + x]) fin++;
      const color = paleta[k];
      if (color) {
        const arr = porColor.get(color) ?? [];
        arr.push(`M${x} ${y}h${fin - x}v1h${x - fin}z`);
        porColor.set(color, arr);
      }
      x = fin;
    }
  }
  return [...porColor].map(([color, partes]) => ({ color, d: partes.join('') }));
}
