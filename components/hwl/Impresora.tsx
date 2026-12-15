'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo de "The Making Of A Printer": una impresora en pixel art (canvas 2D a baja resolución,
 * sin suavizado, tramado Bayer y la paleta de los eventos) que imprime una hoja grande con el scroll.
 * El cabezal recorre cada línea disparando tinta y el dibujo que aparece es el de la historia: una
 * impresora que imprime una impresora. Con `medidor` muestra el avance de la impresión.
 * Con `fijo` (0..1): escena quieta (la usa el registro).
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const C = {
  fondo: '#0c0814', fondo2: '#120b1e', blanco: '#e9dcff', parpado: '#a58ad6', morado: '#4a2290', morado2: '#2f1450',
  papel: '#d9cbe9', papel2: '#c7b6dc', tinta: '#21498e', rosa: '#fa39ba', mag: '#a32198', verde: '#3ddc97',
  claro: '#ffd3ee', oro: '#f8c830', azul: '#4f86ee', negro: '#1a0e20',
};
const MENSAJES: [number, string][] = [
  [0.06, 'EN ESPERA'], [0.14, 'CALENTANDO CABEZAL'], [0.22, 'JALANDO HOJA'], [0.5, 'IMPRIMIENDO…'],
  [0.8, 'IMPRIMIENDO…'], [0.95, 'SECANDO TINTA'], [2, '¡HOJA LISTA!'],
];

// Dibujo a imprimir (rejilla de 40×52): una impresora que imprime una hoja con otra impresora.
const COLS = 40, FILAS = 52;
function dibujo() {
  const g: (string | null)[][] = Array.from({ length: FILAS }, () => Array(COLS).fill(null));
  const linea = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (y >= 0 && y < FILAS && x >= 0 && x < COLS) g[y][x] = c;
    }
  };
  const borde = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    linea(x0, y0, x1, y0, c); linea(x0, y1, x1, y1, c); linea(x0, y0, x0, y1, c); linea(x1, y0, x1, y1, c);
  };
  const caja = (x0: number, y0: number, x1: number, y1: number, c: string) => { for (let y = y0; y <= y1; y++) linea(x0, y, x1, y, c); };
  const T = C.tinta, R = C.rosa;
  // título de la hoja
  for (let x = 3; x < 20; x += 2) g[2][x] = C.parpado;
  for (let x = 31; x < 37; x += 2) g[2][x] = C.parpado;
  // impresora grande
  linea(12, 12, 14, 6, T); linea(14, 6, 26, 6, T); linea(26, 6, 28, 12, T);
  borde(4, 12, 35, 26, T);
  linea(6, 16, 33, 16, T);
  caja(28, 13, 32, 14, R);
  g[14][7] = R;
  linea(8, 22, 31, 22, T);
  // hoja que sale y la impresora pequeña adentro
  borde(10, 22, 29, 44, T);
  linea(17, 30, 18, 27, R); linea(18, 27, 22, 27, R); linea(22, 27, 23, 30, R);
  borde(14, 30, 25, 36, R);
  g[32][23] = T;
  borde(16, 35, 23, 40, R);
  linea(18, 37, 21, 37, T);
  // pie de la hoja
  for (let x = 3; x < 37; x += 3) g[48][x] = C.parpado;
  return g;
}

export function Impresora({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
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
    let hoja = { x: 0, y: 0, w: 0, h: 0, cel: 1 }, imp = { x: 0, y: 0, w: 0, h: 0 };
    const D = dibujo();
    const t0 = performance.now();

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      // hoja a la derecha (el texto de la página va a la izquierda)
      const cel = Math.max(1, Math.floor(Math.min((W * 0.36) / COLS, (H * 0.72) / FILAS)));
      const hw = COLS * cel + 4, hh = FILAS * cel + 4;
      hoja = { x: Math.round(W * 0.76 - hw / 2), y: Math.round(H * 0.2), w: hw, h: hh, cel };
      imp = { x: hoja.x - 10, y: hoja.y - 16, w: hw + 20, h: 18 };
      base = document.createElement('canvas');
      base.width = W; base.height = H;
      const g = base.getContext('2d')!;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        g.fillStyle = bay(x, y) < 0.22 + 0.25 * (y / H) ? C.fondo2 : C.fondo;
        g.fillRect(x, y, 1, 1);
      }
      // la hoja en blanco (con sombra), debajo de la impresora
      for (let y = hoja.y; y < hoja.y + hoja.h; y++) for (let x = hoja.x; x < hoja.x + hoja.w; x++) {
        const u = (x - hoja.x) / hoja.w;
        g.fillStyle = u < 0.04 ? C.blanco : u > 0.94 ? (bay(x, y) < 0.5 ? C.papel2 : C.papel) : C.papel;
        g.fillRect(x, y, 1, 1);
      }
      for (let y = hoja.y + 3; y < hoja.y + hoja.h + 3; y++) if (bay(hoja.x + hoja.w, y) < 0.6) { g.fillStyle = C.negro; g.fillRect(hoja.x + hoja.w, y, 2, 1); }
      for (let k = 0; k < 6; k++) { g.fillStyle = C.papel2; g.fillRect(hoja.x + hoja.w - 6 + k, hoja.y + hoja.h - 1 - k, 6 - k, 1); }
    };

    // Impresora (se dibuja encima de la hoja en cada cuadro, con su cabezal)
    const impresora = (cab: number, activa: boolean, t: number) => {
      const { x, y, w, h } = imp;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
        const u = (xx - x) / w, v = (yy - y) / h;
        ctx.fillStyle = v < 0.1 ? C.blanco : u > 0.93 ? (bay(xx, yy) < 0.5 ? C.morado : C.parpado) : v > 0.8 ? (bay(xx, yy) < 0.5 ? C.parpado : C.papel2) : C.papel;
        ctx.fillRect(xx, yy, 1, 1);
      }
      // bandeja trasera con hojas
      for (let k = 0; k < 3; k++) { ctx.fillStyle = k ? C.papel2 : C.blanco; ctx.fillRect(x + Math.round(w * 0.25) + k, y - 6 + k * 2, Math.round(w * 0.5) - 2 * k, 2); }
      // ventana de cartuchos, panel y ranura
      ctx.fillStyle = C.negro; ctx.fillRect(x + 4, y + 4, 22, 7);
      [C.mag, C.azul, C.oro, C.negro].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 6 + i * 5, y + 5, 3, 5); });
      ctx.fillStyle = C.morado2; ctx.fillRect(x + w - 26, y + 4, 18, 7);
      ctx.fillStyle = activa ? C.verde : C.morado; ctx.fillRect(x + w - 24, y + 6, 12, 1);
      ctx.fillStyle = activa && Math.sin(t * 8) > 0 ? C.verde : C.morado; ctx.fillRect(x + w - 5, y + 5, 2, 2);
      ctx.fillStyle = C.negro; ctx.fillRect(x + 6, y + h - 3, w - 12, 2);
      // cabezal que recorre la línea
      const hx = Math.round(hoja.x + 2 + cab * (COLS * hoja.cel - 1));
      ctx.fillStyle = C.rosa; ctx.fillRect(hx - 3, y + h - 6, 7, 5);
      ctx.fillStyle = C.claro; ctx.fillRect(hx - 3, y + h - 6, 7, 1);
      ctx.fillStyle = C.mag; ctx.fillRect(hx - 3, y + h - 2, 7, 1);
    };

    const hud = () => {
      const p = Math.round(cl((F - 0.22) / 0.72) * 100);
      if (Math.round(F * 100) === lastP) return;
      lastP = Math.round(F * 100);
      if (pct.current) pct.current.textContent = `${p}%`;
      if (barra.current) { barra.current.style.width = `${p}%`; barra.current.style.background = p < 100 ? '#4f86ee' : '#3ddc97'; }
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
      // avance: de 0.22 a 0.94 se imprimen las 52 líneas, celda por celda
      const avance = cl((F - 0.22) / 0.72) * FILAS * COLS;
      const lineaAct = Math.floor(avance / COLS), cab = (avance % COLS) / COLS;
      const { cel } = hoja;
      for (let j = 0; j < FILAS; j++) {
        if (j > lineaAct) break;
        for (let i = 0; i < COLS; i++) {
          if (j === lineaAct && i >= cab * COLS) break;
          const c = D[j][i];
          if (!c) continue;
          ctx.fillStyle = c;
          ctx.fillRect(hoja.x + 2 + i * cel, hoja.y + 2 + j * cel, cel, cel);
        }
      }
      // gotas de tinta bajo el cabezal mientras imprime
      const imprimiendo = F > 0.22 && F < 0.94;
      if (imprimiendo && !reduce) {
        const hx = Math.round(hoja.x + 2 + cab * (COLS * cel - 1)), hy = hoja.y + 2 + Math.min(lineaAct, FILAS - 1) * cel;
        for (let k = 0; k < 3; k++) {
          const yy = imp.y + imp.h + ((t * 30 + k * 5) % Math.max(4, hy - imp.y - imp.h + 2));
          ctx.fillStyle = k % 2 ? C.rosa : C.tinta; ctx.fillRect(hx + k - 1, Math.round(yy), 1, 1);
        }
        ctx.fillStyle = C.rosa; ctx.fillRect(hoja.x + 2, hy, Math.round(cab * COLS * cel), 1);
      }
      impresora(imprimiendo ? cab : 0.5, imprimiendo, t);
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
          <div className="hwl-medidor-fila"><span>IMPRESIÓN</span><span ref={pct}>0%</span></div>
          <div className="hwl-medidor-pista"><div ref={barra} /></div>
          <div className="hwl-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
