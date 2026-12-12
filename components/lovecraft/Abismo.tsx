'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo de A Lovecraftian Mystery: cielo morado con nebulosa y un mar nocturno en pixel art
 * (canvas 2D a baja resolución, sin suavizado, con tramado Bayer).
 * Al hacer scroll se abre un ojo cósmico, emerge la ciudad hundida de R'lyeh, suben tentáculos
 * y, cerca del final, la imagen empieza a fallar. Con `cordura` muestra el medidor de cordura
 * (de 100 % a 0 % según el scroll). Con `fijo` (0..1): escena quieta en ese punto (la usa el registro).
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const sm = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
};
const fbm = (x: number, y: number, s: number) => {
  let v = 0, a = 0.5;
  for (let i = 0; i < 4; i++) { v += a * noise(x, y, s + i * 17); x *= 2.03; y *= 2.03; a *= 0.5; }
  return v;
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

const SKY = ['#0b0416', '#12061f', '#1a0a2e', '#24103d', '#2f1450', '#3b1a62'].map(hex);
const NEB = ['#4a2290', '#6b2fa8', '#8f3fbf', '#b0307f', '#e05cb4'].map(hex);
const TEAL = hex('#235f6b');
const SEA = ['#140a2c', '#0f0824', '#0b061c', '#080414', '#05020c'].map(hex);
const EYE = { out: hex('#1a0a2e'), lid: hex('#a58ad6'), white: hex('#e9dcff'), pup: hex('#05020a'), hi: hex('#ffffff'), iris: ['#d8fff0', '#9dffd9', '#4fd1b5', '#1f7f74', '#0d3b3a'].map(hex) };
const SUSURROS: [number, string][] = [
  [0.08, 'TODO PARECE EN ORDEN'], [0.25, 'ALGO MURMURA BAJO EL AGUA'], [0.45, 'LAS PIEDRAS NO CUADRAN'],
  [0.65, 'EL OJO TE ESTÁ MIRANDO'], [0.85, 'PH’NGLUI MGLW’NAFH…'], [2, 'YA NO HAY VUELTA ATRÁS'],
];

const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const pon = (d: Uint8ClampedArray, i: number, c: RGB) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };

export function Abismo({ cordura = false, fijo }: { cordura?: boolean; fijo?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const susurro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, hz = 0, R = 10, raf = 0, last = 0, tp = 0, F = fijo ?? 0, lastP = -1, mx = 0.5, my = 0.3;
    let skyC = lienzo(1, 1), seaC = lienzo(1, 1), haloC = lienzo(1, 1), cloudC = lienzo(1, 1), eyeC = lienzo(1, 1);
    let ectx = eyeC.getContext('2d')!, eimg = ectx.createImageData(1, 1);
    let stars: [number, number, number, boolean, boolean][] = [];
    let monos: [number, number, number, number][] = [];
    const tents: [number, number, number][] = [[0.1, 0.9, 0], [0.24, 0.7, 1.7], [0.78, 0.8, 3.1], [0.9, 1, 4.4], [0.62, 0.55, 2.2]];
    const t0 = performance.now();

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      hz = Math.round(H * 0.74);
      R = Math.max(10, Math.round(Math.min(W * 0.4, H * 0.25)));
      const asp = W / H;
      // Cielo morado con nebulosa tramada
      skyC = lienzo(W, hz);
      let c2 = skyC.getContext('2d')!, img = c2.createImageData(W, hz), d = img.data;
      for (let y = 0; y < hz; y++) for (let x = 0; x < W; x++) {
        const b = bay(x, y), g = y / hz, u = x / H, v = y / H;
        let col = SKY[Math.min(5, Math.floor(g * 5.4 + b * 0.95))];
        const n = fbm(u * 2.2, v * 2.6, 9), m = fbm(u * 5 + n * 2, v * 5, 23);
        const t = v - 0.32 - (u - asp * 0.5) * 0.22;
        const dens = cl((n - 0.36) * 2.5) * (0.3 + Math.exp(-(t ** 2) * 16));
        const q = dens * 5.2 + (b - 0.5);
        if (q >= 1) col = NEB[Math.min(4, (q - 1) | 0)];
        if (cl((m - 0.6) * 4) * dens + (b - 0.5) * 0.3 > 0.3) col = TEAL;
        pon(d, (y * W + x) * 4, col);
      }
      c2.putImageData(img, 0, 0);
      // Mar en franjas
      seaC = lienzo(W, H - hz);
      c2 = seaC.getContext('2d')!; img = c2.createImageData(W, H - hz); d = img.data;
      for (let y = 0; y < H - hz; y++) for (let x = 0; x < W; x++) pon(d, (y * W + x) * 4, SEA[Math.min(4, Math.floor((y / (H - hz)) * 4.6 + bay(x, y) * 0.9))]);
      c2.putImageData(img, 0, 0);
      // Halo tramado detrás del ojo
      const hs = R * 4;
      haloC = lienzo(hs, hs);
      c2 = haloC.getContext('2d')!; img = c2.createImageData(hs, hs); d = img.data;
      const h1 = hex('#8f3fbf'), h2 = hex('#4fd1b5');
      for (let y = 0; y < hs; y++) for (let x = 0; x < hs; x++) {
        const a = 1 - Math.hypot(x - hs / 2, y - hs / 2) / (hs / 2);
        if (a * 1.3 > bay(x, y) + 0.15) pon(d, (y * hs + x) * 4, a > 0.62 ? h2 : h1);
      }
      c2.putImageData(img, 0, 0);
      // Nubes en bloques
      const ch = Math.max(8, Math.round(H * 0.12));
      cloudC = lienzo(W * 2, ch);
      c2 = cloudC.getContext('2d')!;
      for (let x = 0; x < W * 2; x += 4) for (let y = 0; y < ch; y += 2) {
        if (noise(x * 0.03, y * 0.12, 97) + noise(x * 0.08, y * 0.3, 101) * 0.3 > 0.8) { c2.fillStyle = y < ch * 0.4 ? '#5a2a80' : '#3b1a62'; c2.fillRect(x, y, 4, 2); }
      }
      eyeC = lienzo(2 * R + 1, 2 * R + 1);
      ectx = eyeC.getContext('2d')!;
      eimg = ectx.createImageData(2 * R + 1, 2 * R + 1);
      stars = [];
      for (let i = 0; i < (W * hz) / 120; i++) stars.push([(hash(i, 1, 5) * W) | 0, (hash(i, 2, 5) * hz * 0.9) | 0, hash(i, 3, 5) * 6.28, hash(i, 4, 5) < 0.08, hash(i, 6, 5) < 0.5]);
      monos = [];
      let x = -0.02;
      while (x < 1.02) {
        const w = 0.03 + hash((x * 99) | 0, 3, 7) * 0.07, mid = Math.abs(x - 0.5) < 0.18;
        monos.push([x, w, (mid ? 0.1 : 0.18) + hash((x * 97) | 0, 4, 7) * 0.28, (hash((x * 91) | 0, 5, 7) - 0.5) * 0.9]);
        x += w * (0.8 + hash((x * 87) | 0, 8, 7) * 0.9);
      }
    };

    const ojo = (t: number, o: number) => {
      const cx = W >> 1, cy = Math.round(H * 0.27);
      if (o > 0.02) { ctx.globalAlpha = 0.15 + 0.45 * o; ctx.drawImage(haloC, cx - 2 * R, cy - 2 * R); ctx.globalAlpha = 1; }
      const parpadeo = reduce ? 1 : Math.sin(t * 0.7) > 0.985 ? 0.12 : 1;
      const h = R * 0.62 * o * parpadeo, S = 2 * R + 1, d = eimg.data;
      d.fill(0);
      const ix = R + Math.round((mx - 0.5) * R * 0.5), iy = R + Math.round((my - 0.3) * R * 0.3), ir = R * 0.52;
      const pw = ir * (0.12 + 0.12 * (1 - o)), ph = ir * 0.8;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = x - R, dy = y - R, e = h * (1 - (dx / R) ** 2), i = (y * S + x) * 4;
        if (h < 1) { if (Math.abs(dx) < R && dy === Math.round(R * 0.05 * (1 - (dx / R) ** 2))) pon(d, i, EYE.lid); continue; }
        if (Math.abs(dy) > e) continue;
        if (Math.abs(dy) > e - 1.3) { pon(d, i, EYE.out); continue; }
        const qx = x - ix, qy = y - iy, r = Math.hypot(qx, qy) / ir;
        let c: RGB;
        if (r < 1) {
          c = (qx / pw) ** 2 + (qy / ph) ** 2 < 1 ? EYE.pup : EYE.iris[Math.min(4, Math.floor(r * 4.6 + bay(x, y) * 0.7))];
          if (Math.abs(qx + ir * 0.4) < 1.5 && Math.abs(qy + ir * 0.45) < 1.5) c = EYE.hi;
        } else c = Math.abs(dy) > e - 3 - bay(x, y) * 2 ? EYE.lid : EYE.white;
        pon(d, i, c);
      }
      ectx.putImageData(eimg, 0, 0);
      ctx.drawImage(eyeC, cx - R, cy - R);
    };

    const hud = () => {
      const p = Math.round(100 - F * 100);
      if (p === lastP) return;
      lastP = p;
      if (pct.current) pct.current.textContent = `${p}%`;
      if (barra.current) { barra.current.style.width = `${p}%`; barra.current.style.background = p < 30 ? '#ff5cc0' : '#9dffd9'; }
      const s = SUSURROS.find((z) => F < z[0])?.[1] ?? '';
      if (susurro.current && susurro.current.textContent !== s) susurro.current.textContent = s;
    };

    // El alto de la página se mide cuando cambia (no en cada cuadro: leerlo obliga al navegador a recalcular la página).
    let alto = 1;
    const medir = () => { alto = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const total = () => alto;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || !W || now - last < 33) return;
      last = now;
      const t = reduce ? 3 : (now - t0) / 1000, dt = Math.min(0.1, (now - tp) / 1000);
      tp = now;
      const meta = fijo !== undefined ? fijo : cl(scrollY / total());
      F += (meta - F) * (reduce ? 1 : Math.min(1, dt * 3));
      // Cielo, estrellas y nubes
      ctx.drawImage(skyC, 0, -Math.round(F * H * 0.04));
      for (const [x, y, ph, big, rosa] of stars) {
        const a = Math.sin(t * 1.4 + ph);
        if (a < -0.3) continue;
        ctx.fillStyle = rosa ? '#ffd6f5' : '#e8f7ff'; ctx.fillRect(x, y, 1, 1);
        if (big && a > 0.5) { ctx.fillStyle = rosa ? '#e05cb4' : '#8fdcff'; ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); }
      }
      const cxo = -((t * 2) % (W * 2)) | 0, cyo = Math.round(H * 0.1);
      ctx.drawImage(cloudC, cxo, cyo); ctx.drawImage(cloudC, cxo + W * 2, cyo);
      ojo(t, sm(cl((F - 0.04) / 0.6)));
      // Ciudad hundida
      const sube = sm(cl((F - 0.15) / 0.55));
      for (const [x, w, hh, sk] of monos) {
        const bx = x * W, bw = w * W, top = Math.round(hz - hh * H * sube);
        if (top >= hz - 1) continue;
        const s = sk * bw;
        for (let y = top; y < hz; y++) {
          const f = (y - top) / Math.max(1, hz - top), l = Math.round(bx + s * (1 - f)), r = Math.round(bx + bw + s * 0.6 * (1 - f));
          if (r <= l) continue;
          ctx.fillStyle = '#140a26'; ctx.fillRect(l, y, r - l, 1);
          ctx.fillStyle = '#2a1744'; ctx.fillRect(r - 1, y, 1, 1);
          ctx.fillStyle = '#0a0414'; ctx.fillRect(l, y, 1, 1);
          if (y === top) { ctx.fillStyle = '#4fd1b5'; ctx.fillRect(l, y, r - l, 1); }
          if (hh > 0.3 && (y - top) % 7 === 4 && r - l > 4) { ctx.fillStyle = Math.sin(t * 2 + y + x * 40) > 0.6 ? '#e05cb4' : '#9dffd9'; ctx.fillRect(Math.round((l + r) / 2), y, 1, 1); }
        }
      }
      // Tentáculos
      const tg = sm(cl((F - 0.35) / 0.5));
      if (tg > 0) for (const [bx0, sc, ph] of tents) {
        const L = H * 0.55 * sc * tg;
        for (let i = 0; i <= 40; i++) {
          const s = i / 40, y = Math.round(hz - s * L), x = Math.round(bx0 * W + Math.sin(t * 1.1 + ph + s * 4) * W * 0.03 * s);
          const r = Math.max(1, Math.round((1 - s) * 6 * sc + 1));
          ctx.fillStyle = '#2a1240'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
          ctx.fillStyle = '#3d1a5c'; ctx.fillRect(x, y - r, r, 2 * r);
          ctx.fillStyle = '#6b2fa8'; ctx.fillRect(x + r - 1, y - r, 1, 1);
          if (i % 3 === 1 && r > 1) { ctx.fillStyle = '#ff5cc0'; ctx.fillRect(x - r + 1, y, 1, 1); }
        }
      }
      // Mar, olas y reflejo del ojo
      ctx.drawImage(seaC, 0, hz);
      ctx.fillStyle = '#4fd1b5'; ctx.fillRect(0, hz, W, 1);
      for (let y = hz + 2; y < H; y += 2) {
        const k = (y - hz) / (H - hz), sp = Math.round(4 + k * 10), len = Math.round(2 + k * 4);
        for (let x = 0; x < W; x += sp) if (Math.sin((x * 0.08) / (1 + k) + t * (1 + k) + y * 1.7) > 0.84 - k * 0.2) { ctx.fillStyle = k < 0.3 ? '#c9a6ff' : '#6b2fa8'; ctx.fillRect(x, y, len, 1); }
      }
      const er = Math.round(R * sm(cl((F - 0.04) / 0.6)));
      if (er > 1) {
        ctx.fillStyle = '#9dffd9';
        for (let y = hz + 3, j = 0; y < hz + 40 && y < H; y += 3, j++) { const w = Math.round(er * (1 - j / 14)); if (w > 0) ctx.fillRect((W >> 1) - (w >> 1) + Math.round(Math.sin(t * 2 + y) * 2), y, w, 1); }
      }
      // La locura: franjas que se desfasan
      if (!reduce && F > 0.55) {
        const n = ((F - 0.55) * 14) | 0;
        for (let i = 0; i < n; i++) if (Math.random() < 0.35) { const y = (Math.random() * H) | 0, h = 1 + ((Math.random() * 6) | 0); ctx.drawImage(canvas, 0, y, W, h, Math.round((Math.random() - 0.5) * 12), y, W, h); }
      }
      hud();
    };

    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(build, 120); };
    const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; };
    build();
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    addEventListener('resize', medir);
    raf = requestAnimationFrame(draw);
    addEventListener('resize', onResize);
    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('resize', medir);
      clearTimeout(rt);
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onMove);
    };
  }, [fijo]);

  return (
    <>
      <canvas ref={cv} className="alm-cielo" aria-hidden="true" />
      <div className="alm-velo" aria-hidden="true" />
      {cordura && (
        <div className="alm-cordura" aria-hidden="true">
          <div className="alm-cordura-fila"><span>CORDURA</span><span ref={pct}>100%</span></div>
          <div className="alm-cordura-pista"><div ref={barra} /></div>
          <div ref={susurro} className="alm-cordura-susurro">TODO PARECE EN ORDEN</div>
        </div>
      )}
    </>
  );
}
