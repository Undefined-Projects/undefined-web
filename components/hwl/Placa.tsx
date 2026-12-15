'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo del taller "ESP32 para principiantes": una placa de circuito en pixel art
 * (canvas 2D a baja resolución, sin suavizado, tramado Bayer y la paleta de los eventos).
 * Al hacer scroll la corriente sale del módulo ESP32 por las pistas: cada pista se energiza,
 * los LEDs del extremo se encienden y quedan pulsos viajando. Con `medidor` muestra el arranque
 * (0 % → 100 % con mensajes del monitor serie). Con `fijo` (0..1): escena quieta (la usa el registro).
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
  fondo: '#0c0814', fondo2: '#120b1e', pista: '#2a1446', pista2: '#3a1d5c', cobre: '#6b4a90',
  verde: '#3ddc97', menta: '#b4f5d4', rosa: '#fa39ba', claro: '#ffd3ee', azul: '#4f86ee', oro: '#f8c830',
  blanco: '#e9dcff', parpado: '#a58ad6', morado: '#4a2290', morado2: '#2f1450', negro: '#1a0e20',
};
const LEDS = [C.rosa, C.verde, C.azul, C.oro, C.claro];
const MENSAJES: [number, string][] = [
  [0.08, 'SIN ENERGÍA'], [0.2, 'USB CONECTADO'], [0.36, 'FLASHEANDO… 64%'], [0.52, 'rst:0x1 POWERON'],
  [0.7, 'WIFI CONECTADO'], [0.9, 'LED 2: ON'], [2, 'HOLA, UNDEFINED!'],
];

type Pista = { px: [number, number][]; led: string | null; ini: number; fin: number };

export function Placa({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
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
    let pistas: Pista[] = [];
    let chip = { x: 0, y: 0, w: 0, h: 0 };
    const t0 = performance.now();

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      base = document.createElement('canvas');
      base.width = W; base.height = H;
      const g = base.getContext('2d')!;
      // PCB: fondo tramado con un leve degradado
      const img = g.createImageData(W, H), d = img.data;
      const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
      const f1 = hex(C.fondo), f2 = hex(C.fondo2);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = 0.25 + 0.5 * (x / W) * (1 - y / H);
        const c = bay(x, y) < v ? f2 : f1, i = (y * W + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      // Módulo ESP32 a la derecha
      const cw = Math.round(Math.max(28, Math.min(W * 0.17, H * 0.3))), ch = Math.round(cw * 0.62);
      chip = { x: Math.round(W * 0.8 - cw / 2), y: Math.round(H * 0.66 - ch / 2), w: cw, h: ch };
      // Pistas: salen de los pines del módulo con trazos de 90° y 45°
      pistas = [];
      const n = 30;
      const visitado = new Set<number>();
      for (let i = 0; i < n; i++) {
        const lado = i % 4;
        const k = Math.floor(i / 4) + 1;
        let x = lado === 0 ? chip.x - 1 : lado === 1 ? chip.x + chip.w : chip.x + Math.round((k / 9) * chip.w);
        let y = lado === 2 ? chip.y - 1 : lado === 3 ? chip.y + chip.h : chip.y + Math.round((k / 9) * chip.h);
        if (lado < 2) y = chip.y + 3 + ((k * 7) % (chip.h - 6)); else x = chip.x + 3 + ((k * 11) % (chip.w - 6));
        const dx0 = lado === 0 ? -1 : lado === 1 ? 1 : 0, dy0 = lado === 2 ? -1 : lado === 3 ? 1 : 0;
        const ptsP: [number, number][] = [];
        let dx = dx0, dy = dy0;
        const largo = 40 + Math.floor(hash(i, 1, 3) * Math.max(W, H) * 0.7);
        for (let s = 0; s < largo; s++) {
          x += dx; y += dy;
          if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) break;
          const key = y * W + x;
          if (visitado.has(key) && s > 4) break;
          visitado.add(key);
          ptsP.push([x, y]);
          if (s > 6 && hash(i, s, 9) < 0.035) {
            // giro: seguir hacia afuera, doblar 90° o ir en diagonal (45°), nunca de regreso al módulo
            const lado2 = hash(i, s, 11) < 0.5 ? 1 : -1;
            const px0 = dx0 !== 0 ? 0 : lado2, py0 = dx0 !== 0 ? lado2 : 0;
            const opciones: [number, number][] = [[dx0, dy0], [px0, py0], [dx0 + px0, dy0 + py0]];
            [dx, dy] = opciones[Math.floor(hash(i, s, 13) * 3)];
          }
        }
        if (ptsP.length < 8) continue;
        const led = hash(i, 2, 5) < 0.45 ? LEDS[i % LEDS.length] : null;
        pistas.push({ px: ptsP, led, ini: 0, fin: 0 });
      }
      // Orden de encendido: repartido en el avance del scroll
      const orden = pistas.map((_, i) => i).sort((a, b) => hash(a, 7, 1) - hash(b, 7, 1));
      orden.forEach((pi, j) => {
        const a = 0.12 + (j / orden.length) * 0.78;
        pistas[pi].ini = a; pistas[pi].fin = a + 0.12;
      });
      // Pistas apagadas, vías y LEDs apagados
      for (const p of pistas) {
        g.fillStyle = C.pista;
        for (const [x, y] of p.px) g.fillRect(x, y, 1, 1);
        const [ex, ey] = p.px[p.px.length - 1];
        g.fillStyle = p.led ? C.morado2 : C.cobre;
        g.fillRect(ex - 1, ey - 1, 3, 3);
        if (!p.led) { g.fillStyle = C.fondo; g.fillRect(ex, ey, 1, 1); }
      }
      // Módulo: PCB, blindaje metálico, antena y pines
      g.fillStyle = C.negro; g.fillRect(chip.x - 2, chip.y - 2, chip.w + 4, chip.h + 4);
      g.fillStyle = C.morado; g.fillRect(chip.x - 2, chip.y - 2, chip.w + 4, 1);
      const sx = chip.x + 3, sy = chip.y + 3, sw = Math.round(chip.w * 0.72), sh = chip.h - 6;
      for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) {
        const u = (x - sx) / sw;
        g.fillStyle = y === sy ? C.blanco : u > 0.85 ? (bay(x, y) < 0.5 ? C.parpado : C.morado) : (bay(x, y) < 0.15 ? C.blanco : C.parpado);
        g.fillRect(x, y, 1, 1);
      }
      g.fillStyle = C.morado2;
      g.fillRect(sx + 3, sy + 3, Math.round(sw * 0.4), 2);
      g.fillRect(sx + 3, sy + 7, Math.round(sw * 0.25), 1);
      const ax = sx + sw + 2;
      g.fillStyle = C.oro;
      for (let k = 0; ax + k * 3 < chip.x + chip.w - 2; k++) {
        g.fillRect(ax + k * 3, sy, 1, sh);
        g.fillRect(ax + k * 3, k % 2 ? sy : sy + sh - 1, 3, 1);
      }
    };

    const hud = () => {
      const p = Math.round(F * 100);
      if (p === lastP) return;
      lastP = p;
      if (pct.current) pct.current.textContent = `${p}%`;
      if (barra.current) { barra.current.style.width = `${p}%`; barra.current.style.background = p < 50 ? '#fa39ba' : '#3ddc97'; }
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
      for (const [i, p] of pistas.entries()) {
        const k = cl((F - p.ini) / (p.fin - p.ini));
        if (k <= 0) continue;
        const nLit = Math.floor(k * p.px.length);
        const col = i % 3 === 0 ? C.rosa : C.verde;
        ctx.fillStyle = col;
        for (let j = 0; j < nLit; j++) { const [x, y] = p.px[j]; ctx.fillRect(x, y, 1, 1); }
        // frente de la corriente
        if (k < 1 && nLit > 0) { const [x, y] = p.px[nLit - 1]; ctx.fillStyle = C.claro; ctx.fillRect(x, y, 1, 1); }
        // pulsos viajando por la pista ya energizada
        if (k >= 1 && !reduce) {
          const paso = 18;
          const off = Math.floor((t * 24 + i * 7) % paso);
          ctx.fillStyle = C.claro;
          for (let j = off; j < p.px.length; j += paso) { const [x, y] = p.px[j]; ctx.fillRect(x, y, 1, 1); }
        }
        // LED en el extremo
        if (p.led && k >= 1) {
          const [ex, ey] = p.px[p.px.length - 1];
          const parp = Math.sin(t * 3 + i) > -0.6;
          ctx.fillStyle = parp ? p.led : C.morado2; ctx.fillRect(ex - 1, ey - 1, 3, 3);
          if (parp) {
            ctx.fillStyle = C.claro; ctx.fillRect(ex, ey, 1, 1);
            ctx.fillStyle = p.led;
            for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) {
              const dd = Math.hypot(xx, yy) / 4.5;
              if (dd > 0.4 && dd < 1 && bay(ex + xx, ey + yy) < 0.35 * (1 - dd)) ctx.fillRect(ex + xx, ey + yy, 1, 1);
            }
          }
        }
      }
      // LED de encendido del módulo
      if (F > 0.1) { ctx.fillStyle = Math.sin(t * 4) > 0 || F > 0.3 ? '#e04028' : C.negro; ctx.fillRect(chip.x + chip.w - 4, chip.y + chip.h - 3, 2, 1); }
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
          <div className="hwl-medidor-fila"><span>ARRANQUE</span><span ref={pct}>0%</span></div>
          <div className="hwl-medidor-pista"><div ref={barra} /></div>
          <div className="hwl-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
