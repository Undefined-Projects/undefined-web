'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo fijo del taller "Computer Vision": una línea de inspección en pixel art (canvas 2D a baja
 * resolución, sin suavizado, tramado Bayer y la paleta de los eventos) — la misma idea del simulador
 * Undefined Labs. Las botellas avanzan por la cinta bajo una cámara que las marca como OK o defecto.
 * Con el scroll el modelo "se entrena": al principio se equivoca seguido y al final casi nunca, y el
 * expulsor saca de la línea las que marcó como defectuosas. Con `medidor` muestra la precisión.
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
  verde: '#3ddc97', menta: '#b4f5d4', rosa: '#fa39ba', mag: '#a32198', claro: '#ffd3ee', azul: '#4f86ee',
  marino: '#21498e', oro: '#f8c830', naranja: '#f88828', rojo: '#e04028', parpado: '#a58ad6', blanco: '#e9dcff',
  morado: '#4a2290', morado2: '#2f1450', negro: '#1a0e20', fondo: '#0c0814', fondo2: '#130b20',
};
const MENSAJES: [number, string][] = [
  [0.1, 'MODELO SIN ENTRENAR'], [0.25, 'ÉPOCA 1/10 · ADIVINANDO'], [0.45, 'ÉPOCA 4/10'], [0.65, 'ÉPOCA 7/10'],
  [0.85, 'AJUSTANDO UMBRAL'], [0.97, 'CASI LISTO'], [2, 'MODELO LISTO'],
];

export function Linea({ medidor = false, fijo }: { medidor?: boolean; fijo?: number }) {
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
    let maquina = document.createElement('canvas');
    let cinta = 0, gx = 0, ex = 0, esc = 1;
    const t0 = performance.now();
    const ESP = 30;      // separación entre botellas (pixeles de lienzo, antes de escalar)

    const build = () => {
      const px = Math.max(3, Math.round(Math.max(innerWidth, innerHeight) / 380));
      W = canvas.width = Math.ceil(innerWidth / px);
      H = canvas.height = Math.ceil(innerHeight / px);
      ctx.imageSmoothingEnabled = false;
      esc = H > 260 ? 2 : 1;
      cinta = Math.round(H * 0.74);
      gx = Math.round(W * 0.74);
      ex = Math.round(W * 0.9);
      base = document.createElement('canvas');
      base.width = W; base.height = H;
      const g = base.getContext('2d')!;
      // muro de fábrica tramado con tuberías
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        g.fillStyle = bay(x, y) < 0.3 + 0.3 * (y / H) ? C.fondo2 : C.fondo;
        g.fillRect(x, y, 1, 1);
      }
      for (const [py, c] of [[Math.round(H * 0.12), '#2a1446'], [Math.round(H * 0.15), '#22103a']] as [number, string][]) {
        g.fillStyle = c; g.fillRect(0, py, W, 2);
        for (let x = 10; x < W; x += 40) { g.fillStyle = '#3a1d5c'; g.fillRect(x, py - 1, 2, 4); }
      }
      // cinta, patas y rodillos
      g.fillStyle = C.parpado; g.fillRect(0, cinta, W, 1);
      g.fillStyle = C.morado; g.fillRect(0, cinta + 1, W, 3);
      g.fillStyle = C.morado2; g.fillRect(0, cinta + 4, W, 2);
      for (let x = 6; x < W; x += 12) { g.fillStyle = C.morado2; g.fillRect(x, cinta + 2, 2, 2); }
      for (let x = 20; x < W; x += 70) { g.fillStyle = C.morado; g.fillRect(x, cinta + 6, 2, H - cinta - 6); }
      // Máquina de inspección (capa aparte: va encima de las botellas que la atraviesan)
      maquina = document.createElement('canvas');
      maquina.width = W; maquina.height = H;
      const m = maquina.getContext('2d')!;
      const M = geo();
      const caja = (x: number, y: number, w: number, h: number, c: string) => { m.fillStyle = c; m.fillRect(x, y, w, h); };
      // pilares del túnel, con sombra tramada a la derecha
      for (const px0 of [M.x0, M.x1 - M.pilar]) {
        for (let y = M.techo; y < cinta; y++) for (let x = px0; x < px0 + M.pilar; x++) {
          const u = (x - px0) / M.pilar;
          caja(x, y, 1, 1, u < 0.25 ? C.blanco : u > 0.7 ? (bay(x, y) < 0.5 ? C.morado : C.parpado) : C.parpado);
        }
      }
      // cuerpo superior con rejillas, placa y franja de advertencia
      for (let y = M.techo; y < M.tunel; y++) for (let x = M.x0; x < M.x1; x++) {
        const v = (y - M.techo) / (M.tunel - M.techo);
        caja(x, y, 1, 1, v < 0.12 ? C.blanco : v > 0.8 ? (bay(x, y) < 0.5 ? C.morado : C.parpado) : C.parpado);
      }
      for (let x = M.x0 + 3 * esc; x < M.x0 + 14 * esc; x += 2) caja(x, M.techo + 3 * esc, 1, 3 * esc, C.morado);
      caja(gx - 4 * esc, M.techo + 2 * esc, 12 * esc, 4 * esc, C.negro);
      caja(gx - 4 * esc, M.techo + 2 * esc, 12 * esc, 1, C.morado);
      for (let x = M.x0; x < M.x1; x++) caja(x, M.tunel - 2, 1, 2, ((x >> 1) & 1) ? C.oro : C.negro);
      // marco interior del túnel
      caja(M.x0 + M.pilar, M.tunel, M.x1 - M.x0 - 2 * M.pilar, 1, C.negro);
      // brazo y monitor
      caja(gx - 1, M.mon.y + M.mon.h, 3, M.techo - (M.mon.y + M.mon.h), C.parpado);
      caja(M.mon.x - 2, M.mon.y - 2, M.mon.w + 4, M.mon.h + 4, C.parpado);
      caja(M.mon.x - 2, M.mon.y - 2, M.mon.w + 4, 1, C.blanco);
      caja(M.mon.x - 1, M.mon.y - 1, M.mon.w + 2, M.mon.h + 2, C.negro);
      caja(M.mon.x + M.mon.w - 3 * esc, M.mon.y + M.mon.h + 1, 2 * esc, 1, C.verde);
      // expulsor y contenedor de rechazo
      g.fillStyle = C.rojo; g.fillRect(ex - 3, cinta - 14 * esc, 6, 5 * esc);
      g.fillStyle = C.naranja; g.fillRect(ex - 3, cinta - 14 * esc, 6, 1);
      g.fillStyle = C.rojo;
      for (let y = cinta + 8; y < Math.min(H - 1, cinta + 8 + 18 * esc); y++) { g.fillRect(ex - 6, y, 1, 1); g.fillRect(ex + 16 * esc, y, 1, 1); }
    };

    // Geometría de la máquina (depende de gx, cinta y esc)
    const geo = () => {
      const ancho = 40 * esc, pilar = 4 * esc;
      const x0 = gx - ancho / 2, x1 = gx + ancho / 2;
      const tunel = cinta - 22 * esc, techo = tunel - 10 * esc;
      const mon = { w: 44 * esc, h: 38 * esc, x: gx - 22 * esc, y: techo - 6 * esc - 38 * esc };
      return { x0, x1, pilar, tunel, techo, mon };
    };

    // Botella de perfil, 7×16 (×esc): líquido rosa, etiqueta y tapa. defecto: 0 ok · 1 nivel bajo · 2 sin tapa
    const botella = (x: number, yb: number, defecto: number, s = esc, hasta = Infinity) => {
      const w = 7 * s, h = 16 * s, top = yb - h;
      const nivel = defecto === 1 ? top + 9 * s : top + 4 * s;
      for (let y = top + 3 * s; y < Math.min(yb, hasta); y++) {
        const cuello = y < top + 5 * s;
        const x0 = cuello ? x + 2 * s : x, x1 = cuello ? x + w - 2 * s : x + w;
        ctx.fillStyle = y < nivel ? C.morado2 : C.rosa;
        ctx.fillRect(x0, y, x1 - x0, 1);
        ctx.fillStyle = y < nivel ? C.azul : C.claro; ctx.fillRect(x0, y, 1, 1);
        ctx.fillStyle = C.mag; ctx.fillRect(x1 - 1, y, 1, 1);
      }
      if (hasta > top + 9 * s) { ctx.fillStyle = C.negro; ctx.fillRect(x, top + 9 * s, w, Math.min(3 * s, hasta - top - 9 * s)); ctx.fillStyle = C.rosa; ctx.fillRect(x, top + 9 * s, w, 1); }
      if (defecto !== 2 && hasta > top) { ctx.fillStyle = C.rosa; ctx.fillRect(x + 2 * s, top, w - 4 * s, Math.min(3 * s, hasta - top)); ctx.fillStyle = C.claro; ctx.fillRect(x + 2 * s, top, w - 4 * s, 1); }
    };

    const hud = () => {
      const p = Math.round((0.5 + 0.49 * F) * 1000) / 10;
      if (p === lastP) return;
      lastP = p;
      if (pct.current) pct.current.textContent = `${p.toFixed(1)}%`;
      if (barra.current) { barra.current.style.width = `${F * 100}%`; barra.current.style.background = F < 0.5 ? '#e04028' : F < 0.85 ? '#f8c830' : '#3ddc97'; }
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
      const esp = ESP * esc, vel = 18 * esc;
      const recorrido = t * vel, off = recorrido % esp, baseId = Math.floor(recorrido / esp);
      const acc = 0.5 + 0.49 * F;
      const M = geo();
      let enMaquina: { p: number; defecto: number; marca: boolean; conf: number } | null = null;
      for (let k = 0; k * esp - esp < W + esp; k++) {
        const x = Math.round(off + k * esp - esp), id = baseId - k;
        const defecto = hash(id, 1, 41) < 0.3 ? (hash(id, 2, 41) < 0.5 ? 1 : 2) : 0;
        const acierta = hash(id, 3, 41) < acc;
        const marcaDefecto = acierta ? defecto > 0 : defecto === 0;
        const cx = x + Math.round(3.5 * esc);
        let yb = cinta;
        if (marcaDefecto && cx > ex) {
          const d = cx - ex;
          yb = cinta + Math.min(18 * esc, Math.round(d * 0.9));
          if (d > 40 * esc) continue;
        }
        botella(x, yb, defecto);
        if (cx >= M.x0 && cx < M.x1) {
          enMaquina = { p: (cx - M.x0) / (M.x1 - M.x0), defecto, marca: marcaDefecto, conf: 0.55 + 0.44 * acc * (0.85 + 0.15 * hash(id, 4, 41)) };
        }
        // caja de detección desde que sale de la máquina
        if (cx >= M.x1 && (!marcaDefecto || cx <= ex)) {
          const col = marcaDefecto ? C.rojo : C.verde;
          const x0 = x - 2, y0 = yb - 18 * esc, x1 = x + 7 * esc + 1, y1 = yb + 1;
          ctx.fillStyle = col;
          for (let xx = x0; xx <= x1; xx += 2) { ctx.fillRect(xx, y0, 1, 1); ctx.fillRect(xx, y1, 1, 1); }
          for (let yy = y0; yy <= y1; yy += 2) { ctx.fillRect(x0, yy, 1, 1); ctx.fillRect(x1, yy, 1, 1); }
          ctx.fillRect(x0, y0 - 3 * esc, 5 * esc, 3 * esc);
          // equivocación visible: una marca dorada si el modelo falló
          if (!acierta) { ctx.fillStyle = C.oro; ctx.fillRect(x1 - 1, y0 - 3 * esc, 2 * esc, 2 * esc); }
        }
      }
      // túnel: vidrio tramado, láser que barre la botella y luz interior
      const ti = M.x0 + M.pilar, tw = M.x1 - M.x0 - 2 * M.pilar;
      for (let y = M.tunel + 1; y < cinta; y++) for (let x = ti; x < ti + tw; x++) {
        if (((x * 3 + y * 5) % 11) === 0) { ctx.fillStyle = (x + y) % 2 ? C.azul : C.marino; ctx.fillRect(x, y, 1, 1); }
      }
      if (enMaquina) {
        const ly = Math.round(cinta - 17 * esc + ((enMaquina.p * 2.4) % 1) * 17 * esc);
        ctx.fillStyle = C.rosa; ctx.fillRect(ti, ly, tw, 1);
        ctx.fillStyle = C.claro; ctx.fillRect(ti + (tw >> 2), ly, tw >> 1, 1);
        for (let x = ti; x < ti + tw; x++) if (bay(x, ly + 1) < 0.4) { ctx.fillStyle = C.mag; ctx.fillRect(x, ly + 1, 1, 1); }
      }
      ctx.drawImage(maquina, 0, 0);
      // monitor: la botella en análisis ampliada, revelada por el escaneo, y el veredicto
      const mon = M.mon;
      ctx.fillStyle = '#07050c'; ctx.fillRect(mon.x, mon.y, mon.w, mon.h);
      for (let y = mon.y; y < mon.y + mon.h; y += 2) { ctx.fillStyle = '#0d0a16'; ctx.fillRect(mon.x, y, mon.w, 1); }
      const s2 = 2 * esc, bx = mon.x + 3 * esc, bb = mon.y + mon.h - 3 * esc;
      if (enMaquina) {
        const scan = Math.min(1, enMaquina.p / 0.6);
        const topB = bb - 16 * s2;
        botella(bx, bb, enMaquina.defecto, s2, topB + Math.round(scan * 16 * s2));
        if (scan < 1) {
          const yl = topB + Math.round(scan * 16 * s2);
          ctx.fillStyle = C.rosa; ctx.fillRect(bx - esc, yl, 7 * s2 + 2 * esc, 1);
          // puntos de "pensando"
          for (let k = 0; k < 3; k++) if (Math.floor(t * 4) % 3 >= k) { ctx.fillStyle = C.parpado; ctx.fillRect(mon.x + 26 * esc + k * 4 * esc, mon.y + 12 * esc, 2 * esc, 2 * esc); }
        } else {
          const col = enMaquina.marca ? C.rojo : C.verde;
          const ix = mon.x + 24 * esc, iy = mon.y + 6 * esc, u = 2 * esc;
          ctx.fillStyle = col;
          if (enMaquina.marca) {
            for (let k = 0; k < 6; k++) { ctx.fillRect(ix + k * u, iy + k * u, u, u); ctx.fillRect(ix + (5 - k) * u, iy + k * u, u, u); }
          } else {
            const ch: [number, number][] = [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]];
            for (const [a, b] of ch) ctx.fillRect(ix - u + a * u, iy + b * u, u, u);
          }
          // barra de confianza
          const by = mon.y + 22 * esc, bw = 16 * esc;
          ctx.fillStyle = C.morado2; ctx.fillRect(ix - u, by, bw, 3 * esc);
          ctx.fillStyle = col; ctx.fillRect(ix - u, by, Math.round(bw * enMaquina.conf), 3 * esc);
          for (let k = 0; k < 4; k++) { ctx.fillStyle = C.parpado; ctx.fillRect(ix - u, by + 6 * esc + k * 3 * esc, Math.round((6 + hash(k, 7, 3) * 10) * esc), esc); }
        }
        // LED de estado en el cuerpo de la máquina
        ctx.fillStyle = enMaquina.p < 0.6 ? (Math.sin(t * 10) > 0 ? C.oro : C.naranja) : enMaquina.marca ? C.rojo : C.verde;
        ctx.fillRect(M.x1 - 6 * esc, M.techo + 3 * esc, 2 * esc, 2 * esc);
      } else {
        ctx.fillStyle = C.morado; ctx.fillRect(bx, mon.y + 10 * esc, mon.w - 6 * esc, esc);
      }
      // destello del expulsor
      if (!reduce && Math.sin(t * 6) > 0.7) { ctx.fillStyle = C.oro; ctx.fillRect(ex - 1, cinta - 9 * esc, 2, 2); }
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
          <div className="hwl-medidor-fila"><span>PRECISIÓN</span><span ref={pct}>50.0%</span></div>
          <div className="hwl-medidor-pista"><div ref={barra} /></div>
          <div className="hwl-medidor-msg" ref={msg} />
        </div>
      )}
    </>
  );
}
