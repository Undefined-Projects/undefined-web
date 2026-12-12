'use client';

import { useEffect, useRef } from 'react';
import { BOT_PIEZAS, fbm, hash, noise } from './pixel';

/**
 * Fondo fijo de Minecraft APIs Wars: un corte del mundo en pixel art (canvas 2D a baja resolución).
 * Al hacer scroll, el bot del EQUIPO-07 cava un túnel desde el pasto hasta el bedrock (Y −64),
 * pasando por piedra, cuevas, deepslate, vetas que brillan en la oscuridad y lava.
 * Con `medidor` muestra la coordenada Y del bot abajo a la derecha (como el medidor de profundidad del HackMeThon 3).
 * Con `fijo` (0..1): escena quieta a esa profundidad, sin depender del scroll (la usa el registro).
 */

const B = 8, TOP = 118, BOT = -80;
const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, DEEP = 4, BEDROCK = 5, COAL = 6, IRON = 7, GOLD = 8, RED = 9, LAPIS = 10, DIA = 11, LAVA = 12, LOG = 13, LEAF = 14, CAVE = 15;
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const P: Record<number, RGB[]> = {
  [GRASS]: ['#6fe39a', '#3fbf73', '#2a8f5a'].map(hex), [DIRT]: ['#7f4d40', '#653a35', '#4c2a2c'].map(hex),
  [STONE]: ['#6c6489', '#5a5276', '#474061'].map(hex), [DEEP]: ['#3b3654', '#302b46', '#242036'].map(hex),
  [BEDROCK]: ['#57516e', '#2a2638', '#121019'].map(hex), [LOG]: ['#6b4a36', '#553826', '#3c271c'].map(hex),
  [LEAF]: ['#3fbf73', '#2a8f5a', '#1c6a43'].map(hex), [LAVA]: ['#ffd84a', '#ff8a1a', '#e0461a'].map(hex),
};
const ORE: Record<number, RGB[]> = {
  [COAL]: ['#2a2538', '#15121f'].map(hex), [IRON]: ['#f2cdb0', '#c99a7a'].map(hex), [GOLD]: ['#ffe066', '#ffaa1a'].map(hex),
  [RED]: ['#ff5a86', '#c2154a'].map(hex), [LAPIS]: ['#6a96ff', '#2a4ad0'].map(hex), [DIA]: ['#b5fff6', '#3fd8c8'].map(hex),
};
const ZONAS: [number, string][] = [[60, 'SUPERFICIE'], [0, 'CAPA DE PIEDRA'], [-40, 'DEEPSLATE'], [-62, 'ZONA DIAMANTE'], [-999, 'BEDROCK · FONDO']];
const ECOS: [number, string][] = [[61, ''], [34, 'MINERAL: CARBÓN'], [10, 'MINERAL: HIERRO'], [-12, 'ECO: CUEVA'], [-32, 'MINERAL: ORO'], [-50, 'MINERAL: DIAMANTE'], [-62.5, 'CALOR: LAVA'], [-999, 'NO SE PUEDE CAVAR MÁS']];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function MundoMinero({ medidor = false, equipo = 'EQUIPO-07', fijo }: { medidor?: boolean; equipo?: string; fijo?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const sombra = useRef<HTMLDivElement>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const cifra = useRef<HTMLSpanElement>(null);
  const zona = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const eco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const oc = document.createElement('canvas');
    const octx = oc.getContext('2d');
    if (!octx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rows = TOP - BOT + 1;
    let W = 0, H = 0, cols = 0, sc = 0;
    let grid = new Uint8Array(0), surf = new Int16Array(0);
    let worldC: HTMLCanvasElement | null = null, bgC: HTMLCanvasElement | null = null, skyC: HTMLCanvasElement | null = null;
    let hillC: HTMLCanvasElement | null = null, cloudC: HTMLCanvasElement | null = null;
    let stars: [number, number, number, boolean][] = [], torches: number[] = [], lavas: [number, number][] = [], gems: [number, number, number][] = [];
    let parts: { x: number; y: number; vx: number; vy: number; l: number; c: string }[] = [];

    const gen = () => {
      cols = Math.ceil(W / B) + 2;
      const subX = W / H < 1.05 ? 0.5 : W / H < 1.45 ? 0.62 : 0.72;
      sc = Math.round((W * subX) / B) - 1;
      grid = new Uint8Array(cols * rows);
      surf = new Int16Array(cols);
      const set = (c: number, Y: number, t: number) => { const r = TOP - Y; if (c >= 0 && c < cols && r >= 0 && r < rows) grid[r * cols + c] = t; };
      const get = (c: number, Y: number) => { const r = TOP - Y; return c < 0 || c >= cols || r < 0 || r >= rows ? AIR : grid[r * cols + c]; };
      for (let c = 0; c < cols; c++) {
        let s = 66 + Math.round((fbm(c * 0.045, 0, 3, 3) - 0.5) * 14 + (noise(c * 0.19, 1, 8) - 0.5) * 3);
        if (Math.abs(c - sc - 0.5) < 3) s = 66; // explanada donde arranca el bot
        surf[c] = s;
        for (let Y = s; Y >= BOT; Y--) {
          let t: number;
          if (Y <= -64 || (Y <= -60 && hash(c, Y, 4) < (-59 - Y) / 5)) t = BEDROCK;
          else if (Y === s) t = GRASS;
          else if (Y > s - 4) t = DIRT;
          else if (Y < -2 || (Y < 6 && hash(c, Y, 5) < (6 - Y) / 8)) t = DEEP;
          else t = STONE;
          if (t === STONE || t === DEEP) {
            const o = hash(c, Y, 9);
            if (Y > 0 && o < 0.05) t = COAL;
            else if (Y > -24 && Y < 56 && o < 0.085) t = IRON;
            else if (Y < -6 && o < 0.1) t = GOLD;
            else if (Y < -30 && o < 0.12) t = RED;
            else if (Y > -34 && Y < 30 && o < 0.135) t = LAPIS;
            else if (Y < -44 && o < 0.15) t = DIA;
            const worm = Math.abs(fbm(c * 0.06, Y * 0.09, 21, 3) - 0.5), blob = fbm(c * 0.09, Y * 0.14, 33, 3);
            if (Y < s - 7 && Y > -60 && Math.abs(c - sc - 0.5) > 1.6 && (worm < 0.035 || blob > 0.7)) t = Y < -54 && c !== sc && c !== sc + 1 ? LAVA : CAVE;
          }
          set(c, Y, t);
        }
      }
      // Una veta asegurada a los lados del túnel
      ([[-1, -48, DIA], [2, -52, DIA], [-1, -53, DIA], [2, -58, DIA], [-1, -22, GOLD], [2, -27, GOLD], [-1, 12, IRON], [2, 30, COAL], [2, -37, RED], [-1, -40, RED]] as const)
        .forEach(([dc, Y, t]) => set(sc + dc, Y, t));
      for (let c = sc - 7; c <= sc - 3; c++) for (let Y = -60; Y <= -57; Y++) if (c >= 0) set(c, Y, Y <= -59 ? LAVA : CAVE);
      // Árboles
      let last = -9;
      for (let c = 1; c < cols - 1; c++) {
        if (Math.abs(c - sc) < 6 || c - last < 6 || hash(c, 0, 12) > 0.28) continue;
        last = c;
        const s = surf[c], h = 4 + ((hash(c, 1, 12) * 2) | 0);
        for (let k = 1; k <= h; k++) set(c, s + k, LOG);
        for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
          if ((Math.abs(dx) === 2 && (dy === 1 || dy === -2)) || (dx === 0 && dy < 0)) continue;
          if (get(c + dx, s + h + dy + 1) === AIR && hash(c + dx, dy, 13) > 0.08) set(c + dx, s + h + dy + 1, LEAF);
        }
        set(c, s + h + 2, LEAF);
      }
      worldC = paint(false);
      bgC = paint(true);
      lavas = []; gems = []; torches = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const t = grid[r * cols + c];
        if (t === LAVA) lavas.push([c, r]);
        else if (t === DIA || t === GOLD || t === RED || t === LAPIS) gems.push([c, r, t]);
      }
      for (let Y = surf[sc] - 6; Y > -62; Y -= 11) torches.push(Y);
    };

    // Texturas de 8×8 por bloque, horneadas una vez por tamaño de ventana
    const paint = (back: boolean) => {
      const pw = cols * B, ph = rows * B;
      const cnv = document.createElement('canvas');
      cnv.width = pw; cnv.height = ph;
      const c2 = cnv.getContext('2d');
      if (!c2) return cnv;
      const img = c2.createImageData(pw, ph), d = img.data;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        let t = grid[r * cols + c];
        const Y = TOP - r;
        if (back) t = t === AIR || t === LOG || t === LEAF ? AIR : Y > surf[c] - 4 ? DIRT : Y < -2 ? DEEP : STONE;
        if (t === AIR) continue;
        const cave = t === CAVE;
        if (cave) t = Y < -2 ? DEEP : STONE;
        const ore = ORE[t];
        const base = ore ? (Y < -2 ? DEEP : STONE) : t;
        const pal = P[base], dim = back || cave ? 0.36 : 1;
        for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
          const h = hash(c * B + x, r * B + y, 7);
          let k = h < 0.28 ? 0 : h < 0.8 ? 1 : 2;
          if (x === B - 1 || y === B - 1) k = Math.min(2, k + 1);
          if (x === 0 || y === 0) k = Math.max(0, k - (h < 0.5 ? 1 : 0));
          let col = pal[k];
          if (base === GRASS) { const drip = y < 2 || (y < 4 && hash(c * B + x, r, 11) < 0.45); col = drip ? P[GRASS][k] : P[DIRT][k]; }
          if (base === LOG) col = P[LOG][x === 1 || x === 5 ? 2 : k];
          if (base === LEAF && h < 0.12) continue;
          if (ore && !back && !cave) {
            const cx = x - 3.5, cy = y - 3.5, m = hash(c * B + x, r * B + y, 19);
            if (cx * cx + cy * cy < 9.5 && m < 0.5) col = ore[m < 0.22 ? 0 : 1];
          }
          const i = ((r * B + y) * pw + c * B + x) * 4;
          d[i] = col[0] * dim; d[i + 1] = col[1] * dim; d[i + 2] = col[2] * dim; d[i + 3] = 255;
        }
      }
      c2.putImageData(img, 0, 0);
      return cnv;
    };

    // Cielo: nebulosa magenta con tramado Bayer, estrellas, colinas lejanas y nubes de bloques
    const genSky = () => {
      const sh = Math.ceil(H * 1.25), asp = W / H;
      skyC = document.createElement('canvas');
      skyC.width = W; skyC.height = sh;
      const c2 = skyC.getContext('2d');
      if (!c2) return;
      const img = c2.createImageData(W, sh), d = img.data;
      for (let y = 0; y < sh; y++) for (let x = 0; x < W; x++) {
        const u = x / H, v = y / H, g = Math.min(1, v);
        const col = [22 - 10 * g, 9 - 4 * g, 38 - 14 * g];
        const nx = (u - asp * 0.52) * 1.3, ny = v - 0.3, blob = Math.exp(-(nx * nx * 1.6 + ny * ny * 2.6) * 2.4);
        const n1 = fbm(u * 2.3, v * 2.3, 41, 5), n2 = fbm(u * 5.6 + n1 * 1.7, v * 5.6, 57, 4);
        const dens = Math.max(0, Math.min(1, (blob * (0.45 + 1.05 * n1) + (n2 - 0.5) * 0.3 - 0.16) / 0.8));
        const m = Math.max(0, Math.min(1, (n2 - 0.25) / 0.55));
        col[0] += (87 + 168 * m) * dens * 0.8 + 50 * blob * 0.45;
        col[1] += (18 + 51 * m) * dens * 0.8 + 12 * blob * 0.45;
        col[2] += (112 + 36 * m) * dens * 0.8 + 66 * blob * 0.45;
        const bay = BAYER[(y & 3) * 4 + (x & 3)] / 16;
        const i = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) d[i + k] = Math.floor(col[k] / 14 + bay) * 14;
        d[i + 3] = 255;
      }
      c2.putImageData(img, 0, 0);
      stars = [];
      for (let i = 0; i < (W * sh) / 90; i++) {
        const x = (hash(i, 1, 71) * W) | 0, y = (hash(i, 2, 71) * sh * 0.8) | 0;
        const nx = (x / H - asp * 0.52) * 1.3, ny = y / H - 0.3, near = Math.exp(-(nx * nx * 1.6 + ny * ny * 2.6) * 2.4);
        if (hash(i, 3, 71) < 0.25 + near) stars.push([x, y, hash(i, 4, 71) * 6.28, hash(i, 5, 71) < 0.08]);
      }
      hillC = document.createElement('canvas');
      hillC.width = W; hillC.height = 90;
      const h2 = hillC.getContext('2d');
      if (h2) {
        for (let x = 0; x < W; x += 4) { const top = (20 + fbm(x * 0.006, 0, 83, 3) * 50) | 0; h2.fillStyle = '#2b1745'; h2.fillRect(x, top, 4, 90 - top); h2.fillStyle = '#4a2470'; h2.fillRect(x, top, 4, 2); }
        for (let x = 0; x < W; x += 4) { const top = (44 + fbm(x * 0.01, 3, 89, 3) * 34) | 0; h2.fillStyle = '#1f1133'; h2.fillRect(x, top, 4, 90 - top); h2.fillStyle = '#3a1d5c'; h2.fillRect(x, top, 4, 2); }
      }
      cloudC = document.createElement('canvas');
      cloudC.width = W * 2; cloudC.height = 40;
      const c3 = cloudC.getContext('2d');
      if (c3) for (let x = 0; x < W * 2; x += 8) for (let y = 0; y < 40; y += 4) {
        const n = noise(x * 0.025, y * 0.09, 97) + noise(x * 0.07, y * 0.2, 101) * 0.3;
        if (n > 0.78) { c3.fillStyle = y < 12 ? 'rgba(255,190,232,.26)' : 'rgba(210,140,220,.16)'; c3.fillRect(x, y, 8, 4); }
      }
    };

    let F = 0, tPrev = 0, last = 0, raf = 0, lastY: number | null = null;
    const t0 = performance.now();
    // El alto de la página se mide cuando cambia (no en cada cuadro: leerlo obliga al navegador a recalcular la página).
    let alto = 1, cw = 1, ch = 1;
    const medir = () => { alto = Math.max(1, document.documentElement.scrollHeight - innerHeight); cw = canvas.clientWidth; ch = canvas.clientHeight; };
    const total = () => alto;
    let anchoBarra = '', opSombra = '', posEtiqueta = '';
    const target = () => (fijo !== undefined ? fijo : Math.min(1, scrollY / total()));
    const ease = (f: number) => (f < 0.02 ? 0 : Math.pow((f - 0.02) / 0.98, 1.1));
    const botYAt = (f: number) => { const s = surf[sc] + 1; return s + (-63 - s) * ease(f); };

    const resize = () => {
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      const px = Math.max(3, Math.round(Math.max(w, h) / 400));
      W = canvas.width = oc.width = Math.ceil(w / px);
      H = canvas.height = oc.height = Math.ceil(h / px);
      gen(); genSky(); parts = []; last = 0;
    };

    const drawBot = (x: number, y: number, t: number, digging: boolean) => {
      const sw = digging ? ((t * 7) | 0) % 2 : 0;
      const step = digging ? ((t * 8) | 0) % 2 : 0;
      for (const [a, b, w, h, c] of BOT_PIEZAS) {
        if (a >= 7 && b !== 9) continue; // el pico se dibuja aparte según el golpe
        const hh = b === 13 ? (a === 1 ? 3 - step : 3 - (1 - step) * (digging ? 1 : 0)) : h;
        ctx.fillStyle = c === 'v' ? (a === 3 && b === 0 && Math.sin(t * 6) <= 0 ? '#ffd4f0' : '#ff5cc0') : c;
        ctx.fillRect(x + a, y + b, w, hh);
      }
      const R = (a: number, b: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
      if (!sw) { R(9, 4, 1, 6, '#6b4a36'); R(7, 3, 5, 1, '#7df9ea'); R(7, 4, 1, 1, '#3fd8c8'); R(11, 4, 1, 1, '#3fd8c8'); }
      else { R(9, 10, 1, 6, '#6b4a36'); R(7, 15, 5, 1, '#7df9ea'); R(7, 14, 1, 1, '#3fd8c8'); R(11, 14, 1, 1, '#3fd8c8'); }
    };

    const hud = (botY: number) => {
      const Y = Math.round(botY);
      if (Y !== lastY) {
        lastY = Y;
        const s = (Y < 0 ? '-' : '+') + String(Math.abs(Y)).padStart(3, '0');
        if (cifra.current) Array.from(cifra.current.children).forEach((c, i) => { if (c.textContent !== s[i]) c.textContent = s[i]; });
        if (zona.current) zona.current.textContent = (ZONAS.find((z) => Y > z[0]) ?? ZONAS[ZONAS.length - 1])[1];
        const e = (ECOS.find((z) => Y > z[0]) ?? ECOS[ECOS.length - 1])[1];
        if (eco.current && eco.current.textContent !== e) eco.current.textContent = e;
      }
      const f = target();
      const ancho = (f * 100).toFixed(1) + '%';
      if (barra.current && ancho !== anchoBarra) barra.current.style.width = anchoBarra = ancho;
      const op = (Math.min(1, scrollY / innerHeight) * 0.18 + f * 0.12).toFixed(3);
      if (sombra.current && op !== opSombra) sombra.current.style.opacity = opSombra = op;
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || !W || !worldC || !bgC || !skyC || !hillC || !cloudC) return;
      if (now - last < 33) return;
      last = now;
      const t = reduce ? 2 : (now - t0) / 1000, dt = Math.min(0.1, (now - tPrev) / 1000);
      tPrev = now;
      const prevF = F;
      F += (target() - F) * (reduce ? 1 : Math.min(1, dt * 4));
      const botY = botYAt(F), moving = Math.abs(F - prevF) > 0.0004;
      const anchor = 0.62 + 0.16 * ease(F);
      const feet = (TOP - botY + 1) * B;
      const cam = Math.round(feet - anchor * H), cam0 = (TOP - surf[sc]) * B - 0.62 * H, dc = cam - cam0;
      // Cielo
      ctx.fillStyle = '#07040d'; ctx.fillRect(0, 0, W, H);
      const sy = -Math.round(dc * 0.25);
      ctx.drawImage(skyC, 0, sy);
      for (const [x, y, ph, big] of stars) {
        const a = 0.45 + 0.55 * Math.sin(t * 1.6 + ph);
        if (a < 0.15) continue;
        ctx.fillStyle = `rgba(255,${big ? 236 : 200},${big ? 250 : 240},${a.toFixed(2)})`;
        ctx.fillRect(x, y + sy, big ? 2 : 1, big ? 2 : 1);
      }
      const cx = -((t * 3) % W) | 0;
      ctx.drawImage(cloudC, cx, Math.round(H * 0.14) + sy);
      ctx.drawImage(cloudC, cx + W * 2, Math.round(H * 0.14) + sy);
      ctx.drawImage(hillC, 0, Math.round((TOP - 66) * B - cam - 70 + dc * 0.35));
      // Mundo y túnel con escalera
      ctx.drawImage(worldC, 0, -cam);
      const y0 = (TOP - surf[sc]) * B, y1 = (TOP - Math.ceil(botY - 0.001) + 1) * B;
      if (y1 > y0) {
        ctx.drawImage(bgC, sc * B, y0, B * 2, y1 - y0, sc * B, y0 - cam, B * 2, y1 - y0);
        ctx.fillStyle = '#6b4a36';
        for (let y = y0; y < y1; y++) if (y % 4 === 0) ctx.fillRect(sc * B + B + 1, y - cam, 6, 1);
        ctx.fillRect(sc * B + B + 1, y0 - cam, 1, y1 - y0);
        ctx.fillRect(sc * B + B + 6, y0 - cam, 1, y1 - y0);
      }
      // Grietas en el bloque que pica
      if (moving && botY > -63) {
        const fr = (TOP - Math.floor(botY - 0.001)) * B - cam;
        ctx.fillStyle = 'rgba(10,4,26,.55)';
        for (let k = 0; k < 6; k++) ctx.fillRect(sc * B + ((hash(k, (t * 8) | 0, 3) * 7) | 0), fr + ((hash(k, 9, (t * 8) | 0) * 7) | 0), 2, 1);
      }
      // Antorchas rosas en la pared del túnel
      const lit: [number, number, number][] = [];
      for (const Y of torches) if (Y > botY + 2) {
        const tx = sc * B + B * 2 - 3, ty = (TOP - Y) * B - cam + 2;
        ctx.fillStyle = '#6b4a36'; ctx.fillRect(tx, ty + 2, 1, 4);
        ctx.fillStyle = Math.sin(t * 9 + Y) > 0 ? '#ff5cc0' : '#ffd4f0';
        ctx.fillRect(tx - (Math.sin(t * 5 + Y) > 0.3 ? 1 : 0), ty, 2, 2);
        lit.push([tx, ty, 30]);
      }
      // Bot, su etiqueta y las chispas
      const bx = sc * B - 1, by = Math.round(feet - cam - 16);
      drawBot(bx, by, t, moving);
      const pos = `translate(${Math.round(((bx + 4) * cw) / W)}px,${Math.round((by * ch) / H) - 26}px) translateX(-50%)`;
      if (etiqueta.current && pos !== posEtiqueta) etiqueta.current.style.transform = posEtiqueta = pos;
      if (moving && !reduce && botY > -63) {
        const tp = grid[(TOP - Math.floor(botY - 0.001)) * cols + sc] || STONE, pal = P[tp] ?? ORE[tp] ?? P[STONE];
        for (let k = 0; k < 2; k++) parts.push({ x: bx + 4, y: by + 16, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, l: 0.6, c: `rgb(${pal[k].join(',')})` });
      }
      parts = parts.filter((p) => (p.l -= dt) > 0);
      for (const p of parts) { p.vy += 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); }
      // Oscuridad con luces (casco del bot, antorchas y lava)
      const depth = Math.max(0, Math.min(1, (surf[sc] - botY) / 34));
      if (depth > 0) {
        octx.globalCompositeOperation = 'source-over';
        octx.clearRect(0, 0, W, H);
        octx.fillStyle = `rgba(6,3,16,${(0.9 * depth).toFixed(3)})`;
        octx.fillRect(0, 0, W, H);
        octx.globalCompositeOperation = 'destination-out';
        const hole = (x: number, y: number, r: number, a: number) => {
          const g = octx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          octx.fillStyle = g; octx.fillRect(x - r, y - r, r * 2, r * 2);
        };
        hole(bx + 4, by + 5, 64 + Math.sin(t * 3) * 2, 1);
        for (const [x, y, r] of lit) hole(x, y, r, 0.85);
        const lv: [number, number][] = [];
        for (const [c, r] of lavas) { const y = r * B - cam; if (y > -20 && y < H + 20) lv.push([c * B + 4, y + 4]); }
        for (let i = 0; i < lv.length; i += 2) hole(lv[i][0], lv[i][1], 26, 0.9);
        ctx.drawImage(oc, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < lv.length; i += 3) {
          const g = ctx.createRadialGradient(lv[i][0], lv[i][1], 0, lv[i][0], lv[i][1], 22);
          g.addColorStop(0, 'rgba(255,110,30,.22)'); g.addColorStop(1, 'rgba(255,110,30,0)');
          ctx.fillStyle = g; ctx.fillRect(lv[i][0] - 22, lv[i][1] - 22, 44, 44);
        }
        for (const [x, y] of lit) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
          g.addColorStop(0, 'rgba(255,92,192,.25)'); g.addColorStop(1, 'rgba(255,92,192,0)');
          ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, 32, 32);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // Destellos de las vetas que atraviesan la oscuridad
      for (const [c, r, tp] of gems) {
        const y = r * B - cam;
        if (y < -8 || y > H) continue;
        const a = Math.sin(t * 2.2 + hash(c, r, 61) * 6.28);
        if (a < 0.55) continue;
        const col = tp === DIA ? '181,255,246' : tp === GOLD ? '255,224,102' : tp === RED ? '255,90,134' : '106,150,255';
        ctx.fillStyle = `rgba(${col},${((a - 0.55) * 2.2 * Math.max(0.35, depth)).toFixed(2)})`;
        const gx = c * B + 2 + ((hash(c, r, 62) * 4) | 0), gy = y + 2 + ((hash(c, r, 63) * 4) | 0);
        ctx.fillRect(gx, gy, 1, 1); ctx.fillRect(gx - 1, gy + 1, 3, 1); ctx.fillRect(gx, gy + 2, 1, 1);
      }
      hud(botY);
    };

    resize();
    medir();
    // La página cambia de alto al cargar fuentes e imágenes o al girar el teléfono: se vuelve a medir solo entonces.
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    raf = requestAnimationFrame(draw);
    addEventListener('resize', resize);
    addEventListener('resize', medir);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('resize', medir);
      removeEventListener('resize', resize);
    };
  }, [fijo]);

  return (
    <>
      <canvas ref={cv} className="apw-mundo" aria-hidden="true" />
      <div className="apw-lado" aria-hidden="true" />
      <div className="hm3-velo" aria-hidden="true" />
      <div ref={sombra} className="hm3-sombra" aria-hidden="true" />
      <div ref={etiqueta} className="apw-etiqueta" aria-hidden="true">{equipo}</div>
      {medidor && (
        <div className="hm3-medidor apw-hud" role="img" aria-label="Coordenada Y del bot">
          <div className="hm3-medidor-zona"><span className="hm3-led" /><span ref={zona}>SUPERFICIE</span></div>
          <div className="hm3-medidor-cifra apw-y"><b>Y</b><span ref={cifra} className="hm3-digitos">{[...'+067'].map((ch, i) => <i key={i}>{ch}</i>)}</span></div>
          <div className="hm3-medidor-pista"><div ref={barra} /></div>
          <div ref={eco} className="hm3-medidor-eco" />
        </div>
      )}
    </>
  );
}
