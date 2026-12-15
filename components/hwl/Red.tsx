'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo del taller "Mi Primer IoT": una ciudad de noche en pixel art (canvas 2D a baja resolución,
 * sin suavizado, tramado Bayer y la paleta de los eventos). Al hacer scroll, los sensores de las azoteas
 * se conectan uno a uno: se enciende su LED, emiten ondas WiFi y mandan paquetes de datos a la nube,
 * cuyo dashboard crece con cada nodo. Con `medidor` muestra los nodos en línea.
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
const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

const C = {
  verde: '#3ddc97', menta: '#b4f5d4', rosa: '#fa39ba', claro: '#ffd3ee', azul: '#4f86ee', marino: '#21498e',
  oro: '#f8c830', parpado: '#a58ad6', morado: '#4a2290', morado2: '#2f1450', negro: '#1a0e20', mat2: '#1f7f74',
};
const SKY = ['#08060e', '#0b0814', '#100a1c', '#150c26', '#1b0f30', '#22123a'].map(hex);
const MENSAJES: [number, string][] = [
  [0.1, 'SIN CONEXIÓN'], [0.22, 'BUSCANDO RED…'], [0.36, 'NODO-01 EN LÍNEA'], [0.52, 'HUMEDAD: 62 %'],
  [0.68, 'TEMP: 24.1 °C'], [0.86, 'DASHBOARD ACTUALIZADO'], [2, 'TODO CONECTADO'],
];

type Nodo = { x: number; y: number; umbral: number; fase: number };

export function Red({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const val = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const msg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, last = 0, tp = 0, F = fijo ?? 0, lastN = -1;
    let base = document.createElement('canvas');
    let nodos: Nodo[] = [];
    let estrellas: [number, number, number][] = [];
    let nube = { x: 0, y: 0, r: 0 };
    const t0 = performance.now();

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      base = document.createElement('canvas');
      base.width = W; base.height = H;
      const g = base.getContext('2d')!;
      // Cielo tramado
      const img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = SKY[Math.min(5, Math.floor((y / H) * 5.6 + bay(x, y) * 0.95))], i = (y * W + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      // Nube con dashboard
      nube = { x: Math.round(W * 0.74), y: Math.round(H * 0.2), r: Math.max(8, Math.round(Math.min(W, H) * 0.08)) };
      const disco = (cx: number, cy: number, r: number, c: string) => {
        g.fillStyle = c;
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) g.fillRect(cx + xx, cy + yy, 1, 1);
      };
      const { x: nx, y: ny, r: nr } = nube;
      const partes: [number, number, number][] = [[-1.1, 0.25, 0.75], [0, -0.2, 1], [1.1, 0.25, 0.7], [0.1, 0.45, 0.7]];
      for (const [dx, dy, s] of partes) disco(Math.round(nx + dx * nr), Math.round(ny + dy * nr), Math.round(nr * s) + 1, C.azul);
      for (const [dx, dy, s] of partes) disco(Math.round(nx + dx * nr), Math.round(ny + dy * nr), Math.round(nr * s), C.marino);
      // Edificios con ventanas y nodos en las azoteas
      nodos = [];
      let x = 0;
      while (x < W) {
        const w = 10 + Math.floor(hash(x, 1, 21) * 16), h = Math.round(H * (0.2 + hash(x, 2, 21) * 0.3));
        const top = H - h;
        g.fillStyle = '#1a0d2c'; g.fillRect(x, top, w, h);
        g.fillStyle = '#3a1d5c'; g.fillRect(x, top, w, 1); g.fillRect(x + w - 1, top, 1, h);
        for (let wy = top + 4; wy < H - 3; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 4) {
          const r = hash(wx, wy, 23);
          if (r < 0.2) { g.fillStyle = r < 0.05 ? C.rosa : r < 0.11 ? '#6b4a90' : '#38205a'; g.fillRect(wx, wy, 2, 2); }
        }
        if (hash(x, 3, 21) < 0.92 && x > 2 && x + w < W - 2) {
          const ax = x + 2 + Math.floor(hash(x, 4, 21) * (w - 6));
          nodos.push({ x: ax, y: top - 1, umbral: 0, fase: hash(x, 5, 21) });
          // caja del nodo y antena (apagados)
          g.fillStyle = C.morado; g.fillRect(ax - 1, top - 2, 4, 2);
          g.fillStyle = C.parpado; g.fillRect(ax + 2, top - 5, 1, 3);
        }
        x += w + 1;
      }
      const orden = nodos.map((_, i) => i).sort((a, b) => hash(a, 9, 3) - hash(b, 9, 3));
      orden.forEach((ni, j) => { nodos[ni].umbral = 0.14 + (j / Math.max(1, orden.length - 1)) * 0.74; });
      estrellas = [];
      for (let i = 0; i < (W * H) / 200; i++) estrellas.push([(hash(i, 1, 5) * W) | 0, (hash(i, 2, 5) * H * 0.55) | 0, hash(i, 3, 5) * 6.28]);
    };

    const hud = (n: number) => {
      if (n === lastN) return;
      lastN = n;
      if (val.current) val.current.textContent = `${n}/${nodos.length}`;
      if (barra.current) { barra.current.style.width = `${(n / Math.max(1, nodos.length)) * 100}%`; barra.current.style.background = n === nodos.length ? '#3ddc97' : '#4f86ee'; }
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
      for (const [sx, sy, ph] of estrellas) if (Math.sin(t * 1.3 + ph) > -0.2) { ctx.fillStyle = C.claro; ctx.fillRect(sx, sy, 1, 1); }
      let activos = 0;
      const { x: nx, y: ny, r: nr } = nube;
      for (const [i, n] of nodos.entries()) {
        if (F < n.umbral) continue;
        activos++;
        // LED del nodo
        ctx.fillStyle = Math.sin(t * 5 + i) > -0.5 ? C.verde : C.mat2;
        ctx.fillRect(n.x, n.y - 1, 1, 1);
        // ondas WiFi que se expanden
        if (!reduce) {
          const r = 2 + ((t * 7 + n.fase * 9) % 9);
          ctx.fillStyle = r < 5 ? C.menta : r < 8 ? C.verde : C.mat2;
          for (let a = -2.4; a <= -0.7; a += 0.18) ctx.fillRect(Math.round(n.x + 2 + Math.cos(a) * r), Math.round(n.y - 5 + Math.sin(a) * r), 1, 1);
        }
        // paquetes de datos viajando a la nube
        const tx = nx + Math.round((i % 5 - 2) * nr * 0.3), ty = ny + Math.round(nr * 0.7);
        for (let p = 0; p < 2; p++) {
          const u = ((t * 0.25 + n.fase + p * 0.5) % 1);
          const px2 = Math.round(n.x + 2 + (tx - n.x - 2) * u), py2 = Math.round(n.y - 5 + (ty - n.y + 5) * u);
          ctx.fillStyle = i % 3 === 0 ? C.rosa : C.verde;
          ctx.fillRect(px2, py2, 2, 1);
        }
      }
      // dashboard dentro de la nube: una barra por nodo en línea
      const bw = Math.max(1, Math.floor((nr * 1.6) / Math.max(1, nodos.length)));
      const x0 = Math.round(nx - nr * 0.8), yb = Math.round(ny + nr * 0.35);
      for (let j = 0; j < activos; j++) {
        const h = 2 + Math.round(hash(j, 1, 31) * nr * 0.6);
        ctx.fillStyle = j % 2 ? C.verde : C.mat2;
        ctx.fillRect(x0 + j * bw, yb - h, Math.max(1, bw - 1), h);
        ctx.fillStyle = C.menta; ctx.fillRect(x0 + j * bw, yb - h, Math.max(1, bw - 1), 1);
      }
      hud(activos);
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
          <div className="hwl-medidor-fila"><span>EN LÍNEA</span><span ref={val}>0/0</span></div>
          <div className="hwl-medidor-pista"><div ref={barra} /></div>
          <div className="hwl-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
