'use client';
import { useEffect, useRef } from 'react';
import { T, adorno, buzon, cerca, leerDiseno, posHueco, texturaSuelo, texturasCasa, type Tex } from '@/lib/mundo3d/casa';

/** Pinta una textura (Uint32 RGBA) en el canvas, escalada y con pixeles nítidos. */
function pinta(g: CanvasRenderingContext2D, tex: Tex, w: number, h: number, x: number, y: number, e: number) {
  const datos = new Uint8ClampedArray(w * h * 4); datos.set(new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength));
  for (let i = 3; i < datos.length; i += 4) if (datos[i]) datos[i] = 255; // los pixeles que brillan (alfa 254) se ven opacos aquí
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d')!.putImageData(new ImageData(datos, w, h), 0, 0);
  g.imageSmoothingEnabled = false; g.drawImage(tmp, x, y, w * e, h * e);
}

/** Fachada de una casita vista de frente, con su jardín: la miniatura de la galería del Barrio. */
export function Fachada({ diseno, usuario, avatar, className = '' }: { diseno: unknown; usuario: string; avatar: string | null; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const d = leerDiseno(diseno), g = cv.getContext('2d')!, W = cv.width, H = cv.height, suelo = 46;
    const cielo = g.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#1a0f30'); cielo.addColorStop(1, '#5a2a5a');
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    const ts = texturaSuelo(d.suelo);
    g.fillStyle = '#2f6b24'; g.fillRect(0, H - suelo, W, suelo);
    if (ts) for (let x = 0; x < W; x += T * 0.75) pinta(g, ts, T, T, x, H - suelo, 0.75);
    const t = texturasCasa(d, usuario, avatar), th = t.caras.fi.th;
    const e = Math.min(1.7, (H - suelo - 10) / th), x0 = (W - T * 2 * e) / 2 - 12, base = H - suelo + 4;
    pinta(g, t.caras.fi.tex, T, th, x0, base - th * e, e);
    pinta(g, t.caras.fd.tex, T, th, x0 + T * e, base - th * e, e);
    // Jardín: lo del frente (filas 4–5) y del pasillo, de atrás hacia adelante.
    const u = (T * 2 * e) / 2; // pixeles por celda
    const objs = [...d.objetos].sort((a, b) => a[2] - b[2]);
    const sprite = (tex: Tex, cx: number, fila: number, escala: number) => {
      const s = (escala * u) / T, py = base + (fila - 3.5) * 9;
      pinta(g, tex, T, T, x0 + cx * u - (T * s) / 2, py - T * s, s);
    };
    for (const [k, c, f] of objs) { const a = adorno(k); if (a) sprite(a.tex, posHueco(c, f).x, Math.max(f, 4), a.escala); }
    sprite(buzon(d), 0.35, 5, 0.55);
    if (d.cerca) { const ct = cerca(d); for (const dx of [0.25, 0.75, 1.25, 1.75]) sprite(ct, dx, 6, 0.5); }
  }, [diseno, usuario, avatar]);
  return <canvas ref={ref} width={320} height={240} className={`fachada ${className}`} aria-hidden />;
}
