'use client';

import { useEffect, useRef } from 'react';
import { FRAG, VERT } from './shader';

/** Lo que detecta el sonar según la profundidad (u = 0..1 del descenso). */
const ECOS: [number, string][] = [[0.2, ''], [0.4, 'ECO: MEDUSAS'], [0.52, 'LUZ EXTRAÑA'], [0.63, 'ALGO LARGO'], [0.78, 'TENTÁCULOS'], [0.965, 'ECO COLOSAL'], [2, 'NO MIRES ARRIBA']];
const MAX = 8420;

/**
 * Fondo fijo del HackMeThon 3: escena WebGL a baja resolución (estilo PS2, se escala con píxeles duros).
 * - Sin `fijo`: toda la página es la inmersión. La primera pantalla y un poco más hunden el submarino (T 0..3);
 *   el resto de la página es el descenso (T 3..6.2) y el final, el aterrizaje en el lecho. Con `medidor` muestra la profundidad.
 * - Con `fijo` (0..1): escena quieta a esa profundidad (la usa el registro).
 */
export function FondoAbisal({ fijo, medidor = false }: { fijo?: number; medidor?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const murk = useRef<HTMLDivElement>(null);
  const digitos = useRef<HTMLSpanElement>(null);
  const zona = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const eco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    if (!canvas) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let gl: WebGLRenderingContext | null = null;
    const U: Record<string, WebGLUniformLocation | null> = {};
    let quality = 1, slow = 0, measured = 0, last = 0, raf = 0, T = -1, tPrev = 0;
    const t0 = performance.now();

    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' });
    } catch {
      gl = null;
    }
    const mk = (type: number, src: string) => {
      if (!gl) return null;
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = mk(gl?.VERTEX_SHADER ?? 0, VERT);
    const fs = mk(gl?.FRAGMENT_SHADER ?? 0, FRAG);
    const pr = gl?.createProgram() ?? null;
    if (gl && vs && fs && pr) {
      gl.attachShader(pr, vs);
      gl.attachShader(pr, fs);
      gl.linkProgram(pr);
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        for (const n of ['uRes', 'uTime', 'uSubX', 'uSubScale', 'uDive']) U[n] = gl.getUniformLocation(pr, n);
      } else gl = null;
    } else gl = null;
    if (!gl) canvas.classList.add('sin-webgl');

    // Píxeles grandes: se dibuja a ~1/3 de resolución y CSS lo agranda con image-rendering: pixelated.
    const resize = () => {
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      const px = Math.max(2, Math.round(Math.max(w, h) / 480)) * (quality < 1 ? 2 : 1);
      canvas.width = Math.max(2, Math.ceil(w / px));
      canvas.height = Math.max(2, Math.ceil(h / px));
      last = 0;
    };
    // El alto de la página se mide cuando cambia (no en cada cuadro ni en cada evento de scroll: leerlo obliga a recalcular la página).
    let alto = 1;
    const medir = () => { alto = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const total = () => alto;
    const targetT = () => {
      if (fijo !== undefined) return 2 + 4.2 * fijo;
      const s = scrollY, first = innerHeight * 1.1, tot = total();
      if (s <= 2) return -1;
      if (s < first || tot <= first) return 3 * Math.min(1, s / first);
      return 3 + 3.2 * Math.min(1, (s - first) / (tot - first));
    };
    const hud = () => {
      if (fijo !== undefined) return;
      const f = Math.min(1, scrollY / total());
      const under = Math.min(1, Math.max(0, (scrollY - innerHeight * 0.9) / (innerHeight * 0.8)));
      if (shade.current) shade.current.style.opacity = (under * 0.26 + Math.pow(f, 1.6) * 0.22).toFixed(3);
      if (murk.current) murk.current.style.opacity = Math.pow(Math.max(0, f - 0.15) / 0.85, 1.3).toFixed(3);
      if (!medidor) return;
      const d = Math.round(Math.pow(f, 1.25) * MAX);
      const ds = String(d).padStart(4, '0');
      if (digitos.current) Array.from(digitos.current.children).forEach((c, i) => { if (c.textContent !== ds[i]) c.textContent = ds[i]; });
      if (barra.current) barra.current.style.width = (f * 100).toFixed(1) + '%';
      if (zona.current) zona.current.textContent = f > 0.985 ? 'FONDO · CONTACTO' : d < 1 ? 'SUPERFICIE' : d < 200 ? 'EPIPELÁGICA' : d < 1000 ? 'MESOPELÁGICA' : d < 4000 ? 'BATIAL' : d < 6000 ? 'ABISAL' : 'HADAL';
      const tt = targetT();
      const u = (tt - 2) / 4.2;
      const e = tt < 0 ? '' : (ECOS.find((x) => u < x[0]) ?? ECOS[ECOS.length - 1])[1];
      if (eco.current && eco.current.textContent !== e) eco.current.textContent = e;
    };
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!gl || document.hidden || now - last < 33) return;
      const gap = last ? now - last : 33;
      last = now;
      if (measured < 90) {
        measured++;
        if (measured > 10 && gap > 55) slow++;
        if (slow >= 12 && quality > 0.6) { quality *= 0.5; slow = 0; measured = 0; resize(); }
      }
      const w = canvas.width, h = canvas.height, a = w / h, portrait = a < 1.05;
      // Suaviza los saltos de scroll (enlaces, deslizar rápido) para que el submarino se deslice.
      const tt = targetT(), dt = Math.min(0.1, (now - tPrev) / 1000);
      tPrev = now;
      if (tt < 0) T = T > 0.15 ? T + (0 - T) * Math.min(1, dt * 5) : -1;
      else { const b = T < 0 ? 0 : T; T = b + (tt - b) * Math.min(1, dt * 4); }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, reduce ? 4 : (now - t0) / 1000);
      gl.uniform1f(U.uSubX, portrait ? 0.5 : a < 1.45 ? 0.5 : 0.72);
      gl.uniform1f(U.uSubScale, portrait ? Math.min(1, a * 2) : Math.min(1.75, a * 0.98));
      gl.uniform1f(U.uDive, fijo !== undefined ? 2 + 4.2 * fijo : T);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    resize();
    medir();
    hud();
    const ro = new ResizeObserver(() => { medir(); hud(); });
    ro.observe(document.body);
    raf = requestAnimationFrame(draw);
    const onResize = () => { resize(); medir(); hud(); };
    addEventListener('resize', onResize);
    addEventListener('scroll', hud, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('resize', onResize);
      removeEventListener('scroll', hud);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [fijo, medidor]);

  return (
    <>
      <canvas ref={cv} className="hm3-mar" aria-hidden="true" />
      <div className="hm3-velo" aria-hidden="true" />
      <div ref={shade} className="hm3-sombra" aria-hidden="true" style={fijo !== undefined ? { opacity: 0.25 } : undefined} />
      <div ref={murk} className="hm3-turbio" aria-hidden="true" style={fijo !== undefined ? { opacity: 0.35 } : undefined} />
      {medidor && (
        <div className="hm3-medidor" role="img" aria-label="Medidor de profundidad">
          <div className="hm3-medidor-zona"><span className="hm3-led" /><span ref={zona}>SUPERFICIE</span></div>
          <div className="hm3-medidor-cifra"><span ref={digitos} className="hm3-digitos">{[0, 1, 2, 3].map((i) => <i key={i}>0</i>)}</span><small>m</small></div>
          <div className="hm3-medidor-pista"><div ref={barra} /></div>
          <div ref={eco} className="hm3-medidor-eco" />
        </div>
      )}
    </>
  );
}
