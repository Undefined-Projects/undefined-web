'use client';

/**
 * Mundo de la comunidad: cada persona es una bolita con su @usuario.
 * - Física simple: las bolitas se repelen, los compañeros de equipo se atraen (líneas) y todo flota hacia el centro.
 * - Arrastra el fondo para moverte, la rueda o dos dedos para hacer zoom, arrastra una bolita para moverla.
 * - Clic/toque en una bolita abre su perfil.
 * - Filtros por interés (y "buscan equipo"): se iluminan quienes coinciden y las demás bolitas se apagan.
 * Con "reducir movimiento" se acomoda de una vez y queda quieto.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PALETA, TAM, esAvatar } from '@/lib/avatar';
import type { IdInsignia } from '@/lib/insignias';
import { FilaInsignias } from './Insignias';

/** Pinta el avatar 16×16 en un canvas chico, que luego se escala sin suavizado. */
function avatarCanvas(av: string | null): HTMLCanvasElement | null {
  if (!esAvatar(av)) return null;
  const c = document.createElement('canvas');
  c.width = c.height = TAM;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < TAM * TAM; i++) {
    const col = PALETA[parseInt(av[i], 16)];
    if (col) { ctx.fillStyle = col; ctx.fillRect(i % TAM, Math.floor(i / TAM), 1, 1); }
  }
  return c;
}

export type NodoMundo = { u: string; ed: number; podio: 0 | 1 | 2 | 3; av: string | null; ins: IdInsignia[]; tags: string[]; busca: boolean };
type N = NodoMundo & { x: number; y: number; vx: number; vy: number; r: number; c: string; fijo: boolean; img: HTMLCanvasElement | null; claves: Set<string> };

const BUSCAN = '\u0000buscan';
const clave = (t: string) => t.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Los intereses más comunes (al menos 2 personas), con la forma de escribirlos que más se usa. */
function interesesComunes(nodos: NodoMundo[], max = 12) {
  const cuenta = new Map<string, { n: number; formas: Map<string, number> }>();
  for (const n of nodos) for (const t of new Set(n.tags)) {
    const k = clave(t);
    const c = cuenta.get(k) ?? { n: 0, formas: new Map() };
    c.n += 1; c.formas.set(t, (c.formas.get(t) ?? 0) + 1);
    cuenta.set(k, c);
  }
  return [...cuenta.entries()].filter(([, c]) => c.n >= 2).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).slice(0, max)
    .map(([k, c]) => ({ k, n: c.n, etiqueta: [...c.formas.entries()].sort((a, b) => b[1] - a[1])[0][0] }));
}

// Colores del fósforo (mismos tokens que globals.css).
const COLORES = ['#FA39BA', '#A32198', '#D946EF', '#21498E', '#4F86EE', '#B0559B'];
const PODIO = ['', '#FFD166', '#D9DDE8', '#E7A56B'];
/** Mezcla un color #RRGGBB hacia blanco (t > 0) o hacia negro (t < 0). */
const mezclar = (hex: string, t: number) => '#' + [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16);
  return Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t)).toString(16).padStart(2, '0');
}).join('');
const hash = (s: string) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

export function Mundo({ nodos, enlaces, yo }: { nodos: NodoMundo[]; enlaces: [number, number][]; yo: string | null }) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; n: N } | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [noHay, setNoHay] = useState(false);
  const [filtro, setFiltro] = useState<string | null>(null);
  const comunes = useMemo(() => interesesComunes(nodos), [nodos]);
  const nBuscan = nodos.filter((n) => n.busca).length;

  // Estado mutable de la simulación (fuera de React para no re-renderizar en cada cuadro).
  const sim = useRef({
    ns: [] as N[],
    cam: { x: 0, y: 0, k: 1 },
    destino: null as null | { x: number; y: number; k: number },
    resaltado: -1,
    hover: -1,
    alpha: 1,
    filtro: null as string | null,
    W: 0, H: 0,
    fSans: 'sans-serif', fMono: 'monospace',
  });

  // Crea los nodos con posiciones deterministas (no "saltan" entre recargas).
  useEffect(() => {
    const s = sim.current;
    const R = 60 + Math.sqrt(nodos.length) * 46;
    s.ns = nodos.map((n) => {
      const h = hash(n.u);
      const ang = (h % 3600) / 3600 * Math.PI * 2;
      const rad = R * Math.sqrt(((h >>> 12) % 1000) / 1000);
      return { ...n, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, vx: 0, vy: 0, r: Math.min(22 + n.ed * 7, 50), c: COLORES[h % COLORES.length], fijo: false, img: avatarCanvas(n.av),
        claves: new Set([...n.tags.map(clave), ...(n.busca ? [BUSCAN] : [])]) };
    });
    s.alpha = 1;
    // Arranca centrado en ti, si estás.
    const mio = s.ns.findIndex((n) => n.u === yo);
    if (mio >= 0) s.resaltado = mio;
  }, [nodos, yo]);

  const paso = useCallback(() => {
    const s = sim.current;
    const { ns } = s;
    const a = Math.max(s.alpha, 0.04); // nunca se detiene del todo: flota suave
    // Repulsión y colisión entre todas las bolitas.
    for (let i = 0; i < ns.length; i++) {
      const p = ns[i];
      for (let j = i + 1; j < ns.length; j++) {
        const q = ns[j];
        let dx = q.x - p.x, dy = q.y - p.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 0.5; }
        const d = Math.sqrt(d2);
        const min = p.r + q.r + 44; // deja espacio para el @usuario debajo
        let f = 900 / d2 * a;
        if (d < min) f += (min - d) * 0.18;
        const fx = (dx / d) * f, fy = (dy / d) * f;
        p.vx -= fx; p.vy -= fy; q.vx += fx; q.vy += fy;
      }
    }
    // Compañeros de equipo se atraen.
    for (const [i, j] of enlaces) {
      const p = ns[i], q = ns[j];
      if (!p || !q) continue;
      const dx = q.x - p.x, dy = q.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - (p.r + q.r + 56)) * 0.012 * a;
      p.vx += (dx / d) * f; p.vy += (dy / d) * f; q.vx -= (dx / d) * f; q.vy -= (dy / d) * f;
    }
    // Gravedad al centro, deriva suave y amortiguación.
    const t = performance.now() / 1000;
    for (let i = 0; i < ns.length; i++) {
      const n = ns[i];
      if (n.fijo) { n.vx = n.vy = 0; continue; }
      n.vx += -n.x * 0.0025 * a + Math.sin(t * 0.6 + i) * 0.012;
      n.vy += -n.y * 0.0025 * a + Math.cos(t * 0.5 + i * 1.7) * 0.012;
      n.vx *= 0.82; n.vy *= 0.82;
      n.x += n.vx; n.y += n.vy;
    }
    s.alpha *= 0.992;
  }, [enlaces]);

  const dibujar = useCallback(() => {
    const s = sim.current;
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // Cámara: se acerca suave al destino (búsqueda / "¿dónde estoy?").
    if (s.destino) {
      const d = s.destino;
      s.cam.x += (d.x - s.cam.x) * 0.12; s.cam.y += (d.y - s.cam.y) * 0.12; s.cam.k += (d.k - s.cam.k) * 0.12;
      if (Math.abs(d.x - s.cam.x) < 0.5 && Math.abs(d.k - s.cam.k) < 0.005) s.destino = null;
    }
    const { x: cx, y: cy, k } = s.cam;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s.W, s.H);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (s.W / 2 - cx * k), dpr * (s.H / 2 - cy * k));

    // Con un filtro activo, quienes no coinciden se apagan.
    const coincide = (n: N) => !s.filtro || n.claves.has(s.filtro);

    // Enlaces de equipo.
    ctx.lineWidth = 1.5 / k;
    for (const [i, j] of enlaces) {
      const p = s.ns[i], q = s.ns[j];
      if (!p || !q) continue;
      const activo = [i, j].includes(s.hover) || [i, j].includes(s.resaltado);
      ctx.globalAlpha = coincide(p) && coincide(q) ? 1 : 0.15;
      ctx.strokeStyle = activo ? 'rgba(255,211,238,0.7)' : 'rgba(79,134,238,0.28)';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }

    // Bolitas.
    const t = performance.now() / 1000;
    s.ns.forEach((n, i) => {
      const esYo = n.u === yo;
      const foco = i === s.hover || i === s.resaltado;
      const si = coincide(n);
      ctx.globalAlpha = si ? 1 : 0.16;
      if (s.filtro && si) { // aro verde de "coincide"
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 7, 0, Math.PI * 2);
        ctx.lineWidth = 2 / k; ctx.strokeStyle = '#3DDC97'; ctx.stroke();
      }
      const g = ctx.createRadialGradient(n.x - n.r * 0.35, n.y - n.r * 0.4, n.r * 0.1, n.x, n.y, n.r);
      g.addColorStop(0, mezclar(n.c, 0.5)); g.addColorStop(0.45, n.c); g.addColorStop(1, mezclar(n.c, -0.3));
      if (esYo) { // halo que late
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 10 + Math.sin(t * 2.4) * 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250,57,186,0.18)'; ctx.fill();
      }
      const rr = n.r * (foco ? 1.08 : 1);
      ctx.beginPath(); ctx.arc(n.x, n.y, rr, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      if (n.img) {
        // Avatar: pixel art recortado en círculo sobre la bolita de color (se ve en los pixeles transparentes).
        ctx.save(); ctx.clip();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(n.img, n.x - rr, n.y - rr, rr * 2, rr * 2);
        ctx.restore();
        ctx.beginPath(); ctx.arc(n.x, n.y, rr, 0, Math.PI * 2);
        ctx.lineWidth = 2 / k; ctx.strokeStyle = 'rgba(255,211,238,0.4)'; ctx.stroke();
      }
      if (n.podio) { ctx.lineWidth = 4 / Math.max(k, 0.6); ctx.strokeStyle = PODIO[n.podio]; ctx.stroke(); }
      if (esYo || foco) { ctx.lineWidth = 2.5 / k; ctx.strokeStyle = '#FFD3EE'; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + (n.podio ? 5 : 3), 0, Math.PI * 2); ctx.stroke(); }
      // Inicial dentro y @usuario debajo (si el zoom permite leerlo).
      ctx.fillStyle = '#FFD3EE';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!n.img) {
        ctx.font = `800 ${n.r * 0.8}px ${s.fSans}`;
        ctx.fillText(n.u[0].toUpperCase(), n.x, n.y + 1);
      }
      if ((k > 0.5 && si) || foco || esYo) {
        const fs = (s.W < 640 ? 10 : 13) / k; // tamaño fijo en pantalla
        ctx.font = `${foco || esYo ? 700 : 500} ${fs}px ${s.fMono}`;
        ctx.fillStyle = foco || esYo ? '#FFD3EE' : 'rgba(221,176,205,0.8)';
        ctx.fillText('@' + n.u, n.x, n.y + n.r + 6 / k + fs / 2);
      }
    });
    ctx.globalAlpha = 1;
  }, [enlaces, yo]);

  // Bucle de animación + tamaño del lienzo.
  useEffect(() => {
    const cv = canvas.current!, el = wrap.current!;
    const s = sim.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Las fuentes del sitio (next/font les pone un nombre interno): se leen de las variables CSS.
    const css = getComputedStyle(document.documentElement);
    s.fSans = `${css.getPropertyValue('--font-sans').trim() || 'sans-serif'}, sans-serif`;
    s.fMono = `${css.getPropertyValue('--font-mono').trim() || 'monospace'}, monospace`;
    const ajustar = () => {
      // Tamaño de diseño (clientWidth/Height), no getBoundingClientRect: este incluye el zoom de la transición entre páginas
      // y, si se mide a media animación, el mapa se queda dibujado en un cuarto del espacio.
      const r = { width: el.clientWidth, height: el.clientHeight };
      if (!r.width || !r.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1); // tope 2: en teléfonos 3x el lienzo pesaba más del doble sin verse mejor
      s.W = r.width; s.H = r.height;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      cv.style.width = `${r.width}px`; cv.style.height = `${r.height}px`;
      if (reduce) dibujar();
    };
    const ro = new ResizeObserver(ajustar);
    ro.observe(el); ajustar();
    // Acomoda el mundo antes de mostrarlo y encuadra a todas las personas.
    for (let i = 0; i < (reduce ? 500 : 260); i++) paso();
    if (s.ns.length) {
      const xs = s.ns.map((n) => n.x), ys = s.ns.map((n) => n.y);
      const x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 60, y0 = Math.min(...ys) - 60, y1 = Math.max(...ys) + 80;
      s.cam.x = (x0 + x1) / 2; s.cam.y = (y0 + y1) / 2;
      s.cam.k = Math.min(1.2, Math.max(0.3, Math.min(s.W / (x1 - x0), s.H / (y1 - y0))));
    }

    let raf = 0, cuadro = 0, uso = performance.now(), aLaVista = true;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!reduce) paso();
      // En reposo (nadie lo toca y la cámara no viaja) se dibuja a la mitad de cuadros: la deriva es lenta y no se nota.
      if (!s.destino && performance.now() - uso > 1500 && (cuadro++ & 1)) return;
      dibujar();
    };
    const usar = () => { uso = performance.now(); };
    const USOS = ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const;
    USOS.forEach((n) => el.addEventListener(n, usar, { passive: true }));
    // Pausa cuando la pestaña no se ve o el mapa quedó fuera de la pantalla (la página sigue hacia abajo).
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && aLaVista) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; vis(); });
    io.observe(el);
    document.addEventListener('visibilitychange', vis);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); USOS.forEach((n) => el.removeEventListener(n, usar)); document.removeEventListener('visibilitychange', vis); };
  }, [paso, dibujar, nodos.length, yo]);

  // ── Interacción ──────────────────────────────────────────────
  const aMundo = (px: number, py: number) => {
    const s = sim.current;
    return { x: (px - s.W / 2) / s.cam.k + s.cam.x, y: (py - s.H / 2) / s.cam.k + s.cam.y };
  };
  const tocar = (px: number, py: number) => {
    const { x, y } = aMundo(px, py);
    const ns = sim.current.ns;
    for (let i = ns.length - 1; i >= 0; i--) {
      const n = ns[i];
      if ((n.x - x) ** 2 + (n.y - y) ** 2 <= (n.r + 4) ** 2) return i;
    }
    return -1;
  };

  useEffect(() => {
    const cv = canvas.current!;
    const s = sim.current;
    const punteros = new Map<number, { x: number; y: number }>();
    let arrastre: { tipo: 'nodo' | 'fondo'; i: number; movio: boolean; sx: number; sy: number } | null = null;
    let pellizco: { d: number; k: number } | null = null;
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    const down = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      punteros.set(e.pointerId, p);
      s.destino = null;
      if (punteros.size === 2) {
        const [a, b] = [...punteros.values()];
        pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), k: s.cam.k };
        if (arrastre?.tipo === 'nodo') s.ns[arrastre.i].fijo = false;
        arrastre = null;
        return;
      }
      const i = tocar(p.x, p.y);
      arrastre = { tipo: i >= 0 ? 'nodo' : 'fondo', i, movio: false, sx: p.x, sy: p.y };
      if (i >= 0) { s.ns[i].fijo = true; s.alpha = Math.max(s.alpha, 0.3); }
    };
    const move = (e: PointerEvent) => {
      const p = pos(e);
      if (punteros.has(e.pointerId)) {
        const prev = punteros.get(e.pointerId)!;
        punteros.set(e.pointerId, p);
        if (pellizco && punteros.size === 2) {
          const [a, b] = [...punteros.values()];
          s.cam.k = Math.min(3, Math.max(0.2, pellizco.k * (Math.hypot(a.x - b.x, a.y - b.y) / pellizco.d)));
          return;
        }
        if (arrastre) {
          if (Math.hypot(p.x - arrastre.sx, p.y - arrastre.sy) > 5) arrastre.movio = true;
          if (arrastre.tipo === 'nodo') {
            const w = aMundo(p.x, p.y); const n = s.ns[arrastre.i]; n.x = w.x; n.y = w.y;
          } else {
            s.cam.x -= (p.x - prev.x) / s.cam.k; s.cam.y -= (p.y - prev.y) / s.cam.k;
          }
        }
      }
      if (e.pointerType === 'mouse') {
        const i = arrastre?.tipo === 'nodo' ? arrastre.i : tocar(p.x, p.y);
        s.hover = i;
        cv.style.cursor = i >= 0 ? 'pointer' : arrastre ? 'grabbing' : 'grab';
        setTip(i >= 0 ? { x: p.x, y: p.y, n: s.ns[i] } : null);
      }
    };
    const up = (e: PointerEvent) => {
      punteros.delete(e.pointerId);
      if (punteros.size < 2) pellizco = null;
      if (!arrastre) return;
      if (arrastre.tipo === 'nodo') {
        s.ns[arrastre.i].fijo = false;
        if (!arrastre.movio) router.push(`/hackers/${s.ns[arrastre.i].u}`);
      }
      arrastre = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      s.destino = null;
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const antes = aMundo(px, py);
      s.cam.k = Math.min(3, Math.max(0.2, s.cam.k * Math.exp(-e.deltaY * 0.0015)));
      const despues = aMundo(px, py);
      s.cam.x += antes.x - despues.x; s.cam.y += antes.y - despues.y;
    };
    const leave = () => { s.hover = -1; setTip(null); };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', leave);
    cv.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
      cv.removeEventListener('pointerleave', leave); cv.removeEventListener('wheel', wheel);
    };
  }, [router]);

  const irA = (u: string) => {
    const s = sim.current;
    const i = s.ns.findIndex((n) => n.u === u.toLowerCase().replace(/^@/, ''));
    setNoHay(i < 0);
    if (i < 0) return;
    s.resaltado = i;
    s.destino = { x: s.ns[i].x, y: s.ns[i].y, k: Math.max(s.cam.k, 1.1) };
  };
  const filtrar = (k: string | null) => {
    setFiltro(k);
    const s = sim.current;
    s.filtro = k;
    if (!k) return;
    // Encuadra a quienes coinciden.
    const si = s.ns.filter((n) => n.claves.has(k));
    if (!si.length) return;
    const xs = si.map((n) => n.x), ys = si.map((n) => n.y);
    const x0 = Math.min(...xs) - 80, x1 = Math.max(...xs) + 80, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 100;
    s.destino = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.min(1.3, Math.max(0.3, Math.min(s.W / (x1 - x0), s.H / (y1 - y0)))) };
  };
  const zoom = (f: number) => { const s = sim.current; s.destino = { x: s.cam.x, y: s.cam.y, k: Math.min(3, Math.max(0.2, s.cam.k * f)) }; };

  return (
    <div className="mundo">
      <div className="mundo-barra">
        <form className="mundo-buscar" onSubmit={(e) => { e.preventDefault(); irA(busqueda); }}>
          <input value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setNoHay(false); }} placeholder="Buscar @usuario" aria-label="Buscar usuario" list="mundo-usuarios" autoComplete="off" />
          <datalist id="mundo-usuarios">{nodos.map((n) => <option key={n.u} value={n.u} />)}</datalist>
          <button className="btn btn--accent" type="submit">Buscar</button>
        </form>
        <div className="mundo-controles">
          {yo && nodos.some((n) => n.u === yo) && <button className="btn btn--ghost" type="button" onClick={() => irA(yo)}>¿Dónde estoy?</button>}
          <button className="btn btn--ghost mundo-zoom" type="button" onClick={() => zoom(1.4)} aria-label="Acercar">+</button>
          <button className="btn btn--ghost mundo-zoom" type="button" onClick={() => zoom(1 / 1.4)} aria-label="Alejar">−</button>
        </div>
        {noHay && <p className="mundo-nohay" role="status">No encontramos a @{busqueda.replace(/^@/, '')} en el mundo.</p>}
      </div>
      {(comunes.length > 0 || nBuscan > 0) && (
        <div className="mundo-filtros" role="group" aria-label="Filtrar por interés">
          <span className="eyebrow">Filtrar</span>
          <button type="button" aria-pressed={!filtro} onClick={() => filtrar(null)}>Todos</button>
          {nBuscan > 0 && <button type="button" className="mundo-filtro--buscan" aria-pressed={filtro === BUSCAN} onClick={() => filtrar(filtro === BUSCAN ? null : BUSCAN)}>Buscan equipo · {nBuscan}</button>}
          {comunes.map((c) => (
            <button key={c.k} type="button" aria-pressed={filtro === c.k} onClick={() => filtrar(filtro === c.k ? null : c.k)}>{c.etiqueta} · {c.n}</button>
          ))}
        </div>
      )}
      <div ref={wrap} className="mundo-lienzo">
        <canvas ref={canvas} role="img" aria-label={`Mundo de la comunidad con ${nodos.length} personas. Abajo está la lista de perfiles.`} />
        {tip && (
          <div className="mundo-tip" style={{ left: tip.x, top: tip.y }}>
            <strong>@{tip.n.u}</strong>
            <span>{tip.n.ed ? `${tip.n.ed} ${tip.n.ed === 1 ? 'evento' : 'eventos'}` : 'Aún sin eventos'}{tip.n.podio ? ` · podio ${['', '🥇', '🥈', '🥉'][tip.n.podio]}` : ''}{tip.n.busca ? ' · busca equipo' : ''}</span>
            <FilaInsignias ids={tip.n.ins} size={14} />
          </div>
        )}
        <p className="mundo-ayuda mono">arrastra para moverte · rueda o dos dedos para zoom · clic para ver el perfil</p>
      </div>
    </div>
  );
}
