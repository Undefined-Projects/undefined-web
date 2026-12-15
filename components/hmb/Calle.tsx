'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo de Hack My Business: una calle de negocios de noche en pixel art
 * (canvas 2D a baja resolución, sin suavizado, con tramado Bayer y la paleta de los eventos).
 * Al hacer scroll la auditoría avanza: un escáner rosa recorre la calle y cada negocio pasa de
 * "vulnerable" (vitrina apagada y alerta roja parpadeando) a "protegido" (luces y candado verde).
 * Con `medidor` muestra el nivel de seguridad (0 % → 100 % según el scroll).
 * Con `fijo` (0..1): escena quieta en ese punto (la usa el registro).
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (t: number) => t * t * (3 - 2 * t);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

// Paleta de las ilustraciones de eventos (HackMeThon 2)
const C = {
  mag: '#a32198', rosa: '#fa39ba', claro: '#ffd3ee', marino: '#21498e', azul: '#4f86ee', verde: '#3ddc97',
  violeta: '#d946ef', negro: '#1a0e20', menta: '#b4f5d4', morado: '#4a2290', morado2: '#2f1450', morado3: '#24103d',
  oro: '#f8c830', naranja: '#f88828', rojo: '#e04028', parpado: '#a58ad6', blanco: '#e9dcff',
};
const SKY = ['#0a070c', '#0e0816', '#140a20', '#1a0c2a', '#221036', '#2a1442'].map(hex);
const TOLDOS: [string, string][] = [[C.rosa, C.claro], [C.azul, C.claro], [C.verde, C.menta], [C.violeta, C.claro], [C.oro, C.claro]];
const MENSAJES: [number, string][] = [
  [0.1, 'PUERTO 22 ABIERTO'], [0.25, 'CONTRASEÑA: admin123'], [0.4, 'WIFI SIN CIFRAR'],
  [0.55, 'RESPALDOS AL DÍA'], [0.75, 'CUENTAS CON 2FA'], [0.95, 'PARCHES APLICADOS'], [2, 'NEGOCIO PROTEGIDO'],
];

type Tienda = { x: number; w: number; h: number; umbral: number; toldo: [string, string]; icono: number };

const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

export function Calle({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const msg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, piso = 0, raf = 0, last = 0, tp = 0, F = fijo ?? 0, lastP = -1;
    let cielo = lienzo(1, 1), fondoC = lienzo(1, 1), oscura = lienzo(1, 1), segura = lienzo(1, 1), calle = lienzo(1, 1);
    let tiendas: Tienda[] = [];
    let estrellas: [number, number, number, boolean][] = [];
    const t0 = performance.now();

    // Dibuja la fila de tiendas en `c`; `luz` = vitrinas encendidas (versión protegida)
    const pintarTiendas = (c: HTMLCanvasElement, luz: boolean) => {
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      for (const [i, t] of tiendas.entries()) {
        const top = piso - t.h;
        // muro de ladrillo tramado
        for (let y = top; y < piso; y++) for (let x = t.x; x < t.x + t.w; x++) {
          const fila = Math.floor((y - top) / 4), junta = (y - top) % 4 === 0 || (x + (fila % 2) * 4) % 8 === 0;
          const u = (x - t.x) / t.w;
          g.fillStyle = junta ? C.morado2 : u > 0.86 ? (bay(x, y) < 0.5 ? C.morado2 : C.morado) : (bay(x, y) < 0.8 ? C.morado : C.mag);
          g.fillRect(x, y, 1, 1);
        }
        g.fillStyle = C.parpado; g.fillRect(t.x, top, t.w, 1);
        // letrero
        const lw = Math.round(t.w * 0.6), lx = t.x + Math.round((t.w - lw) / 2), ly = top + 3;
        g.fillStyle = C.negro; g.fillRect(lx, ly, lw, 5);
        g.fillStyle = luz ? TOLDOS[i % TOLDOS.length][0] : C.morado;
        for (let k = 2; k < lw - 2; k += 3) g.fillRect(lx + k, ly + 2, 2, 1);
        // toldo a rayas con festón
        const ay = ly + 8;
        for (let x = t.x - 2; x < t.x + t.w + 2; x++) {
          const par = Math.floor((x - t.x) / 4) % 2 === 0;
          g.fillStyle = par ? t.toldo[0] : t.toldo[1];
          g.fillRect(x, ay, 1, 4);
          if ((x - t.x) % 4 === 1) g.fillRect(x, ay + 4, 2, 1);
        }
        g.fillStyle = C.negro; g.fillRect(t.x - 2, ay + 5, t.w + 4, 1);
        // vitrina y puerta
        const vy = ay + 8, vh = piso - vy - 3, vw = Math.round(t.w * 0.55);
        const vx = t.x + 3, dx = vx + vw + 3, dw = Math.max(5, t.x + t.w - 3 - dx);
        g.fillStyle = C.parpado; g.fillRect(vx - 1, vy - 1, vw + 2, vh + 2);
        if (luz) {
          for (let y = vy; y < vy + vh; y++) for (let x = vx; x < vx + vw; x++) {
            g.fillStyle = bay(x, y) < 0.35 + (y - vy) / vh * 0.4 ? '#3a1d10' : '#5b3410';
            g.fillRect(x, y, 1, 1);
          }
          // estantes con productos
          for (let sy = vy + 4; sy < vy + vh; sy += 6) {
            g.fillStyle = C.claro; g.fillRect(vx, sy, vw, 1);
            for (let x = vx + 1; x < vx + vw - 2; x += 3) {
              const hh = 1 + Math.floor(hash(x, sy, i) * 3);
              g.fillStyle = [C.azul, C.oro, C.verde, C.rosa, C.violeta][Math.floor(hash(x, sy, i + 9) * 5)];
              g.fillRect(x, sy - hh, 2, hh);
            }
          }
          g.fillStyle = C.oro; g.fillRect(vx, vy, vw, 1);
        } else {
          g.fillStyle = C.morado3; g.fillRect(vx, vy, vw, vh);
          for (let y = vy; y < vy + vh; y++) { const x = vx + 2 + Math.floor((y - vy) / 2); if (x < vx + vw && (y & 1)) { g.fillStyle = C.morado2; g.fillRect(x, y, 1, 1); } }
        }
        g.fillStyle = luz ? C.marino : C.morado2; g.fillRect(dx, vy, dw, piso - vy);
        g.fillStyle = luz ? '#5b3410' : C.morado3; g.fillRect(dx + 1, vy + 2, dw - 2, Math.round((piso - vy) * 0.4));
        g.fillStyle = C.oro; g.fillRect(dx + dw - 2, vy + Math.round((piso - vy) * 0.6), 1, 2);
      }
    };

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      piso = Math.round(H * 0.8);
      // Cielo tramado
      cielo = lienzo(W, piso);
      let g = cielo.getContext('2d')!;
      const img = g.createImageData(W, piso), d = img.data;
      for (let y = 0; y < piso; y++) for (let x = 0; x < W; x++) {
        const c = SKY[Math.min(5, Math.floor((y / piso) * 5.2 + bay(x, y) * 0.95))], i = (y * W + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      // Luna creciente
      const mx = Math.round(W * 0.82), my = Math.round(H * 0.14), mr = Math.max(5, Math.round(H * 0.035));
      for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
        if (Math.hypot(x, y) <= mr && Math.hypot(x - mr * 0.45, y + mr * 0.3) > mr * 0.85) { g.fillStyle = Math.hypot(x + 2, y - 2) < mr * 0.6 ? C.menta : C.claro; g.fillRect(mx + x, my + y, 1, 1); }
      }
      // Edificios del fondo con ventanas
      fondoC = lienzo(W, piso);
      g = fondoC.getContext('2d')!;
      let x = 0;
      while (x < W) {
        const w = 14 + Math.floor(hash(x, 1, 3) * 26), h = Math.round(H * (0.22 + hash(x, 2, 3) * 0.3));
        const top = piso - h;
        g.fillStyle = '#160a24'; g.fillRect(x, top, w, h);
        g.fillStyle = '#241036'; g.fillRect(x, top, w, 1); g.fillRect(x + w - 1, top, 1, h);
        for (let wy = top + 4; wy < piso - 4; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 4) {
          const r = hash(wx, wy, 7);
          if (r < 0.18) { g.fillStyle = r < 0.06 ? C.rosa : r < 0.12 ? '#6b4a90' : '#3b2258'; g.fillRect(wx, wy, 2, 2); }
        }
        if (hash(x, 4, 3) < 0.3) { g.fillStyle = C.parpado; g.fillRect(x + (w >> 1), top - 6, 1, 6); }
        x += w + 1;
      }
      // Tiendas: anchos variables, cada una con su umbral de "auditada"
      tiendas = [];
      x = 2;
      let k = 0;
      while (x < W - 10) {
        const w = 34 + Math.floor(hash(k, 1, 11) * 26);
        tiendas.push({ x, w, h: Math.round(H * (0.2 + hash(k, 2, 11) * 0.06)), umbral: 0, toldo: TOLDOS[Math.floor(hash(k, 3, 11) * TOLDOS.length)], icono: Math.floor(hash(k, 4, 11) * 3) });
        x += w + 4 + Math.floor(hash(k, 5, 11) * 8);
        k++;
      }
      const orden = tiendas.map((_, i) => i).sort((a, b) => hash(a, 6, 11) - hash(b, 6, 11));
      orden.forEach((ti, n) => { tiendas[ti].umbral = 0.08 + (n / Math.max(1, orden.length - 1)) * 0.84; });
      oscura = lienzo(W, H); segura = lienzo(W, H);
      pintarTiendas(oscura, false); pintarTiendas(segura, true);
      // Banqueta y calle
      calle = lienzo(W, H - piso);
      g = calle.getContext('2d')!;
      for (let y = 0; y < H - piso; y++) for (let xx = 0; xx < W; xx++) {
        const v = y / (H - piso);
        g.fillStyle = y < 4 ? (bay(xx, y) < 0.5 ? C.morado : C.morado2) : (bay(xx, y) < v * 1.2 ? '#08050c' : '#120a1c');
        g.fillRect(xx, y, 1, 1);
      }
      g.fillStyle = C.parpado; g.fillRect(0, 0, W, 1);
      g.fillStyle = C.azul; g.fillRect(0, 4, W, 1);
      const ly = Math.round((H - piso) * 0.6);
      g.fillStyle = C.oro;
      for (let xx = 0; xx < W; xx += 12) g.fillRect(xx, ly, 6, 1);
      estrellas = [];
      for (let i = 0; i < (W * piso) / 140; i++) estrellas.push([(hash(i, 1, 5) * W) | 0, (hash(i, 2, 5) * piso * 0.6) | 0, hash(i, 3, 5) * 6.28, hash(i, 4, 5) < 0.4]);
    };

    const icono = (t: Tienda, seguro: boolean, tm: number) => {
      const cx = t.x + (t.w >> 1), cy = piso - t.h - 8;
      if (seguro) {
        // candado cerrado verde
        ctx.fillStyle = C.verde; ctx.fillRect(cx - 3, cy, 7, 5);
        ctx.fillStyle = C.menta; ctx.fillRect(cx - 3, cy, 7, 1);
        ctx.fillStyle = C.verde; ctx.fillRect(cx - 2, cy - 3, 1, 3); ctx.fillRect(cx + 2, cy - 3, 1, 3); ctx.fillRect(cx - 1, cy - 4, 3, 1);
        ctx.fillStyle = C.negro; ctx.fillRect(cx, cy + 2, 1, 2);
        return;
      }
      if (Math.sin(tm * 6 + t.x) < -0.2) return;          // parpadeo
      ctx.fillStyle = t.icono === 0 ? C.rojo : C.oro;
      // triángulo de alerta
      for (let y = 0; y < 6; y++) ctx.fillRect(cx - y, cy - 4 + y, 2 * y + 1, 1);
      ctx.fillStyle = C.negro; ctx.fillRect(cx, cy - 2, 1, 2); ctx.fillRect(cx, cy + 1, 1, 1);
    };

    const hud = () => {
      const p = Math.round(F * 100);
      if (p === lastP) return;
      lastP = p;
      if (pct.current) pct.current.textContent = `${p}%`;
      if (barra.current) { barra.current.style.width = `${p}%`; barra.current.style.background = p < 40 ? '#e04028' : p < 80 ? '#f8c830' : '#3ddc97'; }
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
      ctx.drawImage(cielo, 0, 0);
      for (const [x, y, ph, rosa] of estrellas) {
        if (Math.sin(t * 1.3 + ph) < -0.2) continue;
        ctx.fillStyle = rosa ? C.claro : C.azul; ctx.fillRect(x, y, 1, 1);
      }
      ctx.drawImage(fondoC, 0, Math.round(F * H * 0.02));
      // Tiendas: cada una se toma de la versión oscura o protegida según el avance
      for (const tienda of tiendas) {
        const seguro = F >= tienda.umbral;
        const top = piso - tienda.h - 12;
        ctx.drawImage(seguro ? segura : oscura, tienda.x - 2, top, tienda.w + 4, piso - top, tienda.x - 2, top, tienda.w + 4, piso - top);
        icono(tienda, seguro, t);
      }
      ctx.drawImage(calle, 0, piso);
      // Escáner: una línea rosa que barre la calle, con estela tramada
      const fuerza = sm(cl(F * 4)) * (1 - sm(cl((F - 0.9) * 10)));
      if (fuerza > 0.02) {
        const sx = Math.round(((t * 0.18) % 1) * (W + 40)) - 20;
        for (let k = 0; k < 18; k++) {
          const x = sx - k;
          for (let y = Math.round(piso * 0.45); y < piso; y += 1) if (bay(x, y) < (1 - k / 18) * 0.55 * fuerza) { ctx.fillStyle = k < 2 ? C.claro : C.rosa; ctx.fillRect(x, y, 1, 1); }
        }
      }
      // Postes de luz
      ctx.fillStyle = C.parpado;
      for (let x = 30; x < W; x += 90) { ctx.fillRect(x, piso - Math.round(H * 0.28), 1, Math.round(H * 0.28)); ctx.fillStyle = C.oro; ctx.fillRect(x - 1, piso - Math.round(H * 0.28) - 1, 3, 2); ctx.fillStyle = C.parpado; }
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
      <canvas ref={cv} className="hmb-calle" aria-hidden="true" />
      <div className="hmb-velo" aria-hidden="true" />
      {medidor && (
        <div className="hmb-medidor" aria-hidden="true">
          <div className="hmb-medidor-fila"><span>SEGURIDAD</span><span ref={pct}>0%</span></div>
          <div className="hmb-medidor-pista"><div ref={barra} /></div>
          <div className="hmb-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
