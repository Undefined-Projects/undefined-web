'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo de "The Making Of A Screen": un muro de LEDs en pixel art (canvas 2D a baja resolución,
 * sin suavizado, tramado Bayer y la paleta de los eventos) que se arma con el scroll. Un cautín coloca
 * y suelda los LEDs fila por fila (con chispas); al terminar hay una prueba de pixeles y después el panel
 * enciende con "UNDEFINED · HARDWARE LABS" desplazándose. Con `medidor` muestra el ensamble.
 * Con `fijo` (0..1): escena quieta (la usa el registro).
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const C = {
  fondo: '#0c0814', pcb: '#120a1e', hueco: '#07040c', apagado: '#2a1440', apagado2: '#3a1d5c',
  rosa: '#fa39ba', claro: '#ffd3ee', mag: '#a32198', verde: '#3ddc97', menta: '#b4f5d4', azul: '#4f86ee',
  oro: '#f8c830', naranja: '#f88828', parpado: '#a58ad6', blanco: '#e9dcff', marino: '#21498e',
};
const MENSAJES: [number, string][] = [
  [0.06, 'PANEL VACÍO'], [0.35, 'SOLDANDO LEDS…'], [0.62, 'SOLDANDO LEDS…'], [0.7, 'CABLEANDO EL PANEL'],
  [0.8, 'PRUEBA DE PIXELES'], [0.95, 'TEXTO EN MOVIMIENTO'], [2, '¡FUNCIONA!'],
];

// Fuente 5×7 para el texto del panel
const GLIFOS: Record<string, string[]> = {
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'], I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
const MENSAJE = 'UNDEFINED · HARDWARE LABS · ';

export function Pantalla({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const msg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, last = 0, tp = 0, F = fijo ?? 0, lastP = -1;
    let base = document.createElement('canvas');
    let cols = 0, filas = 0, ox = 0, oy = 0;
    const PASO = 4;
    // Mapa del texto: columnas encendidas por fila (7 filas por 6 columnas por letra)
    const texto: boolean[][] = Array.from({ length: 7 }, () => []);
    for (const ch of MENSAJE) {
      const g = GLIFOS[ch] ?? GLIFOS[' '];
      for (let j = 0; j < 7; j++) { for (let i = 0; i < 5; i++) texto[j].push(g[j][i] === '1'); texto[j].push(false); }
    }
    const t0 = performance.now();

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      cols = Math.floor((W - 6) / PASO);
      filas = Math.floor((H - 6) / PASO);
      ox = Math.floor((W - cols * PASO) / 2) + 1;
      oy = Math.floor((H - filas * PASO) / 2) + 1;
      base = document.createElement('canvas');
      base.width = W; base.height = H;
      const g = base.getContext('2d')!;
      // placa del panel con huecos para cada LED y tornillos en las esquinas
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        g.fillStyle = bay(x, y) < 0.25 ? C.pcb : C.fondo;
        g.fillRect(x, y, 1, 1);
      }
      for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
        g.fillStyle = C.hueco; g.fillRect(ox + i * PASO, oy + j * PASO, 2, 2);
      }
      for (let y = oy - 1; y < oy + filas * PASO; y += PASO * 8) { g.fillStyle = '#1c0f2c'; g.fillRect(0, y, W, 1); }
    };

    const hud = () => {
      const p = Math.round(F * 100);
      if (p === lastP) return;
      lastP = p;
      if (pct.current) pct.current.textContent = `${p}%`;
      if (barra.current) { barra.current.style.width = `${p}%`; barra.current.style.background = p < 70 ? '#f8c830' : '#fa39ba'; }
      const s = MENSAJES.find((z) => F < z[0])?.[1] ?? '';
      if (msg.current && msg.current.textContent !== s) msg.current.textContent = s;
    };

    let alto = 1;
    const medir = () => { alto = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || !W || now - last < 33) return;
      last = now;
      const t = reduce ? 3 : (now - t0) / 1000, dt = Math.min(0.1, (now - tp) / 1000);
      tp = now;
      const meta = fijo !== undefined ? fijo : cl(scrollY / alto);
      F += (meta - F) * (reduce ? 1 : Math.min(1, dt * 3));
      ctx.drawImage(base, 0, 0);
      // 1) ensamble: de 0.05 a 0.62 se colocan los LEDs, fila por fila
      const total = cols * filas;
      const colocados = Math.floor(cl((F - 0.05) / 0.57) * total);
      const encendido = cl((F - 0.7) / 0.08);      // prueba de pixeles
      const texto_on = F > 0.8;
      // fila del texto centrada en el panel (letras de 2×2 LEDs)
      const tf = Math.floor(filas / 2) - 7, desp = reduce ? 0 : Math.floor(t * 8);
      for (let n = 0; n < colocados; n++) {
        const j = Math.floor(n / cols), i = n % cols;
        const x = ox + i * PASO, y = oy + j * PASO;
        let c = (i + j) % 2 ? C.apagado : C.apagado2;
        if (texto_on) {
          const tj = Math.floor((j - tf) / 2), ti = Math.floor((i + desp) / 2) % texto[0].length;
          if (tj >= 0 && tj < 7 && texto[tj][ti]) c = tj < 3 ? C.claro : C.rosa;
          else if (hash(i, j + Math.floor(t * 2), 9) < 0.01) c = C.verde;
        } else if (encendido > 0) {
          // barrido de prueba: una banda de colores que recorre el panel
          const banda = Math.floor(encendido * (cols + 20)) - i - j * 0.3;
          if (banda > 0 && banda < 6) c = [C.rosa, C.verde, C.azul, C.oro, C.claro, C.mag][Math.floor(banda)];
        }
        ctx.fillStyle = c; ctx.fillRect(x, y, 2, 2);
        if (c !== C.apagado && c !== C.apagado2) { ctx.fillStyle = C.blanco; ctx.fillRect(x, y, 1, 1); }
      }
      // 2) el cautín y las chispas en el LED que se está soldando
      if (colocados < total && colocados > 0) {
        const j = Math.floor(colocados / cols), i = colocados % cols;
        const x = ox + i * PASO, y = oy + j * PASO;
        ctx.fillStyle = C.oro; ctx.fillRect(x, y, 2, 2);
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = k < 4 ? C.blanco : k < 9 ? C.parpado : C.mag;
          ctx.fillRect(x + 2 + k, y - 2 - k, 1, 1); ctx.fillRect(x + 3 + k, y - 2 - k, 1, 1);
        }
        if (!reduce) for (let k = 0; k < 5; k++) {
          const a = t * 9 + k * 1.3, r = 2 + ((t * 7 + k) % 4);
          ctx.fillStyle = k % 2 ? C.oro : C.naranja;
          ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 1 + Math.sin(a) * r * 0.6), 1, 1);
        }
        // humo
        for (let k = 0; k < 6; k++) {
          const yy = y - 4 - k * 2, xx = x + Math.round(Math.sin(t * 2 + k) * 2);
          if (bay(xx, yy) < 0.5) { ctx.fillStyle = C.parpado; ctx.fillRect(xx, yy, 1, 1); }
        }
      }
      hud();
    };

    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(build, 120); };
    build();
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    addEventListener('resize', medir);
    addEventListener('resize', onResize);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clearTimeout(rt);
      removeEventListener('resize', medir);
      removeEventListener('resize', onResize);
    };
  }, [fijo]);

  return (
    <>
      <canvas ref={cv} className="hwl-fondo" aria-hidden="true" />
      <div className="hwl-velo" aria-hidden="true" />
      {medidor && (
        <div className="hwl-medidor" aria-hidden="true">
          <div className="hwl-medidor-fila"><span>ENSAMBLE</span><span ref={pct}>0%</span></div>
          <div className="hwl-medidor-pista"><div ref={barra} /></div>
          <div className="hwl-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
