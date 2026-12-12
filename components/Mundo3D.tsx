'use client';

/**
 * Undefined 3D World · El faro.
 * Un lobby en primera persona (no es un juego): empiezas en la linterna del faro, viendo la tormenta por los vidrios.
 * Por la escotilla bajas al islote y al muelle, desde donde se ve el faro completo con su luz encendida.
 *
 * Motor de raycasting propio. Renderiza a 320×200 y el CSS escala con pixeles nítidos.
 *  - Linterna: vidrios y barandal como círculos exactos; el piso fuera del vidrio deja ver el islote y el mar muy abajo.
 *  - Islote: muros por celdas (DDA) con alturas (el faro es alto, la puerta tiene dintel); el mar llega al horizonte.
 *  - Tormenta: cielo panorámico con nubes, lluvia, relámpagos magenta y el haz del faro girando.
 *  - Mirar arriba/abajo (inclinación de horizonte), sprites con z-buffer, controles de teclado, mouse y táctiles.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStage } from './Stage';
import { PixelAvatar } from './PixelAvatar';
import { createClient } from '@/lib/supabase/client';
import { PALETA } from '@/lib/avatar';
import { T, CIELO_H, CIELO_W, crearTexturas, lampara, mult, retrato, rnd, type Tex } from '@/lib/mundo3d/texturas';
import { crearIslaHM, type Dibujo, type EquipoHM } from '@/lib/mundo3d/isla-hm';
import { SUELOS, adorno, buzon, cerca, leerDiseno, posHueco, texturaSuelo, texturasCasa, trofeo } from '@/lib/mundo3d/casa';
import {
  ALTO, ANCHO, CX, CY, INICIO_ISLA, INICIO_LINTERNA, MAPA, OBJETOS, ORILLA, RETRATOS, R_BARANDAL, R_GALERIA, R_VIDRIO,
  ANCHO_PUERTA, MURO, PARCELAS, PILARES, PUERTA_BALCON, levantarCasas, caminable, caminableLinterna, enBalcon, polar, zonaEn, type Nivel, type Objeto,
} from '@/lib/mundo3d/mapa';

/** Resolución lógica del mundo (la de pixel art); en modo nítido se dibuja a E veces esto. */
const W0 = 320;
const H0 = 200;
const CLAVE_NITIDO = 'u3d-nitido';
const FOV = 0.66;
const TORMENTA = [30, 24, 50];
const OSCURO = [10, 7, 12];
const ALTURA_FARO = 14.6; // los ojos en la linterna quedan sobre el balcón del faro (ver FARO_PIEZAS)
const BANDA = 0.9;        // alto de la linterna en la punta del faro
const OJO_LINTERNA = ALTURA_FARO - BANDA + 0.5; // altura de los ojos sobre el mar, en la linterna
const PANELES = 10;       // paneles de vidrio de la linterna
const PITCH_MIN = -170;
/** Fichas de información al apuntar (en pixeles del mundo de 320×200): compactas para no tapar la vista. */
const FICHA = { titulo: 5.5, texto: 4.6, renglon: 6, cabeza: 9, ancho: 136 };
const FICHA_CERCA = 4.2; // a qué distancia se abre la ficha

/**
 * El faro visto desde afuera: un faro clásico de franjas rojas y blancas, dibujado de forma analítica (cada rayo contra
 * conos y cilindros), no con los muros de celdas. Por dentro (planta baja) y para los choques siguen mandando las celdas.
 * Cada pieza: [radio abajo, radio arriba, z abajo, z arriba, tipo].
 */
const FARO_PIEZAS: [number, number, number, number, 'torre' | 'balcon' | 'barandal' | 'linterna' | 'cupula' | 'remate'][] = [
  [4.4, 2.3, 0, 13.5, 'torre'],
  [3.0, 3.0, 13.5, 13.72, 'balcon'],
  [3.0, 3.0, 13.72, 14.15, 'barandal'],
  [1.6, 1.6, 13.72, 14.95, 'linterna'],
  [1.85, 0.3, 14.95, 16.65, 'cupula'],
  [0.3, 0.0, 16.65, 17.05, 'remate'],
];
const FARO_R_MAX = 4.4;
// Las piezas en arreglos planos (el ciclo por pixel no desarma tuplas): radio = P + Q·z, de z0 a z1, radio máximo RM.
const NP = FARO_PIEZAS.length;
const PZ_Q = FARO_PIEZAS.map(([r0, r1, z0, z1]) => (r1 - r0) / (z1 - z0));
const PZ_P = FARO_PIEZAS.map(([r0, , z0], i) => r0 - PZ_Q[i] * z0);
const PZ_Z0 = FARO_PIEZAS.map((p) => p[2]), PZ_Z1 = FARO_PIEZAS.map((p) => p[3]);
const PZ_RM = FARO_PIEZAS.map((p) => Math.max(p[0], p[1]));
const PZ_TIPO = FARO_PIEZAS.map((p) => p[4]);
/** Ventanitas de la torre: [ángulo, altura]. */
const VENTANAS = [[0, 3.2], [Math.PI, 3.2], [-Math.PI / 2, 5.4], [Math.PI / 2, 4.9], [0.9, 7.6], [Math.PI - 0.9, 7.6], [-0.6, 9.8], [Math.PI + 0.6, 9.8], [Math.PI / 2, 11.6]];
const VEN_A = VENTANAS.map((v) => v[0]), VEN_Z = VENTANAS.map((v) => v[1]);
const VEN_ZMIN = Math.min(...VEN_Z) - 0.32, VEN_ZMAX = Math.max(...VEN_Z) + 0.32;
/** Diferencia entre dos ángulos, sin signo y ya envuelta a [0, π]. */
const difAng = (d: number) => Math.abs(d - Math.PI * 2 * Math.round(d / (Math.PI * 2)));
/** Seno por tabla (el mar lo pide varias veces por pixel). */
const SEN = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i * Math.PI * 2) / 4096));
const sen = (v: number) => SEN[((v * 651.8986469044033) | 0) & 4095];
/** Bruma precalculada para una distancia: [q, r, g, b] (lo que queda del color y lo que se suma del fondo). */
const bruma = (d: number, dentro: boolean, o: Float64Array) => {
  const f = Math.min(1, d / (dentro ? 9 : 17)), k = f * f, n = dentro ? OSCURO : TORMENTA;
  o[0] = 1 - k; o[1] = n[0] * k; o[2] = n[1] * k; o[3] = n[2] * k;
};
const mezcla = (c: number, o: Float64Array) => (0xff000000 | ((((c >>> 16) & 255) * o[0] + o[3]) << 16) | ((((c >>> 8) & 255) * o[0] + o[2]) << 8) | ((c & 255) * o[0] + o[1])) >>> 0;
const FARO_LUZ_Z = 14.35; // centro de la linterna (para el halo)
const FRANJA = 2.15;      // alto de cada franja roja o blanca
const RGB = (r: number, g: number, b: number) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;   // cuánto se puede mirar hacia abajo (desde el balcón se ve el islote)

// Celdas del islote: 0 mar · 1 interior/puerta · 2 roca · 3 muelle · 4 muro · 5 plaza del HackMeThon · 6 puente · 7 plaza de la Comunidad
const TIPO = new Uint8Array(ANCHO * ALTO);
for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
  const c = MAPA[y][x];
  TIPO[y * ANCHO + x] = c === '~' ? 0 : c === '.' || c === 'P' ? 1 : c === 'r' ? 2 : c === 'd' ? 3 : c === 'h' ? 5 : c === 'p' ? 6 : c === 'k' ? 7 : c === 'b' ? 8 : 4;
}
const SUELO_CHAR = ['~', '.', 'r', 'd', '', 'h', 'p', 'k', 'b'];
/** Suelo propio de cada jardín del Barrio (índice de SUELOS; 0 = el pasto de siempre) y sus texturas. */
const PISO_CASA = new Uint8Array(ANCHO * ALTO);
const TEX_SUELOS = SUELOS.map((_, k) => texturaSuelo(k));
const ALTURA: Record<string, number> = { F: ALTURA_FARO, V: ALTURA_FARO, P: ALTURA_FARO, I: 1, E: 1, R: 0.8, H: 3.4, A: 2.6, L: 1.7, C: 1.75 };
/** Qué remate (número de edición) lleva cada pilar, por celda. */
const TOPE_PILAR = new Map(Object.entries(PILARES).map(([k, p]) => [p.y * ANCHO + p.x, k]));
type Golpe = { ch: string; perp: number; lado: number; h: number; desde: number; celda: number };
const golpes: Golpe[] = [];
type Texturas = ReturnType<typeof crearTexturas>;

type Sprite = {
  tipo: 'objeto' | 'retrato' | 'lampara';
  nivel: Nivel; id: string; x: number; y: number; tex: Tex; escala: number; alto: number; solido: number;
  /** Tamaño de la textura si no es la de 64×64 (p. ej. la escultura del robot, que es alta). */
  tw?: number; th?: number;
  /** Cuadros de animación (las luces del Arduino, la carrera): se alternan con el tiempo. */
  anim?: Tex[]; fase?: number;
  objeto?: Objeto; usuario?: string; dist?: number;
  /** Buzón de una casita del Barrio (su usuario está en `usuario`). */
  casa?: boolean;
};
/** Listas que se rellenan en cada cuadro (se reutilizan para no crear basura). */
const delNivel: Sprite[] = [], conLetrero: Sprite[] = [];
const masLejosPrimero = (a: Sprite, b: Sprite) => b.dist! - a.dist!;
type Interactivo = { etiqueta: string; accion: () => void } | null;
type Modo = 'inicio' | 'jugando' | 'pausa' | 'terminal';
/** Terminal abierta: muestra una página del sitio dentro del mundo. */
type Terminal = { titulo: string; href: string };

/**
 * Traduce una tecla a una acción. Se revisa la tecla física (code), la letra (key) y el código numérico (keyCode):
 * algunos sistemas (métodos de entrada en Linux, extensiones, distribuciones de teclado) no mandan los tres.
 */
type Accion = 'adelante' | 'atras' | 'izq' | 'der' | 'girarIzq' | 'girarDer' | 'mirarArriba' | 'mirarAbajo' | 'correr' | 'usar' | 'mapa' | 'pausa';
const POR_CODE: Record<string, Accion> = {
  KeyW: 'adelante', KeyS: 'atras', KeyA: 'izq', KeyD: 'der', ArrowUp: 'adelante', ArrowDown: 'atras', ArrowLeft: 'girarIzq', ArrowRight: 'girarDer',
  KeyR: 'mirarArriba', KeyF: 'mirarAbajo', ShiftLeft: 'correr', ShiftRight: 'correr', KeyE: 'usar', Enter: 'usar', NumpadEnter: 'usar', Space: 'usar', KeyM: 'mapa', KeyP: 'pausa',
};
const POR_KEY: Record<string, Accion> = {
  w: 'adelante', s: 'atras', a: 'izq', d: 'der', r: 'mirarArriba', f: 'mirarAbajo', e: 'usar', m: 'mapa', p: 'pausa',
  arrowup: 'adelante', arrowdown: 'atras', arrowleft: 'girarIzq', arrowright: 'girarDer', shift: 'correr', enter: 'usar', ' ': 'usar',
};
const POR_KEYCODE: Record<number, Accion> = { 87: 'adelante', 83: 'atras', 65: 'izq', 68: 'der', 82: 'mirarArriba', 70: 'mirarAbajo', 69: 'usar', 77: 'mapa', 80: 'pausa', 16: 'correr', 13: 'usar', 32: 'usar', 37: 'girarIzq', 38: 'adelante', 39: 'girarDer', 40: 'atras' };
const accionDe = (e: KeyboardEvent): Accion | undefined => POR_CODE[e.code] ?? POR_KEY[(e.key ?? '').toLowerCase()] ?? POR_KEYCODE[e.keyCode];
export type Habitante = { u: string; av: string | null };

/** Una casita del Barrio: de quién es, en qué parcela y su diseño (jsonb de la tabla casas). */
export type CasaMundo = { u: string; av: string | null; parcela: number; d: unknown; premio?: boolean };

export function Mundo3D({ comunidad, equiposHM = [], casas = [] }: { comunidad: Habitante[]; equiposHM?: EquipoHM[]; casas?: CasaMundo[] }) {
  const router = useRouter();
  const stage = useStage();
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Capa de texto (letreros y fichas) a la resolución real de la pantalla: el mundo es de 320×200 y ahí el texto chico se ve borroso. */
  const capa = useRef<HTMLCanvasElement>(null);
  const [modo, setModo] = useState<Modo>('inicio');
  const [zona, setZona] = useState('Linterna del faro');
  const [aviso, setAviso] = useState<Interactivo>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [yo, setYo] = useState<{ u: string; av: string | null } | null>(null);
  const yoRef = useRef<string | null>(null);
  useEffect(() => { yoRef.current = yo?.u ?? null; }, [yo]);
  const [tactil, setTactil] = useState(false);
  const [mapa, setMapa] = useState(false);
  // Gráficos nítidos: el mismo mundo dibujado a más resolución (se recuerda en este navegador).
  // Escala de dibujo: 1 = pixel art (320×200). En nítido se ajusta sola entre 1.5× y 3× según lo que aguante el equipo.
  const [nitido, setNitido] = useState(false);
  const [escala, setEscala] = useState(1);
  useEffect(() => { try { setNitido(localStorage.getItem(CLAVE_NITIDO) === '1'); } catch {} }, []);
  useEffect(() => { st.current.bajoEscala = false; setEscala(nitido ? 2 : 1); }, [nitido]);
  const cambiarNitido = useCallback(() => setNitido((v) => { try { localStorage.setItem(CLAVE_NITIDO, v ? '0' : '1'); } catch {} return !v; }), []);
  const tactilRef = useRef(false);

  const st = useRef({
    nivel: 'linterna' as Nivel, x: INICIO_LINTERNA.x, y: INICIO_LINTERNA.y, ang: INICIO_LINTERNA.ang, pitch: 0, bob: 0, paso: 0,
    teclas: new Set<string>(), giroMouse: 0, pitchMouse: 0, palanca: { x: 0, y: 0 }, giroTactil: 0, pitchTactil: 0,
    mapa: false, modo: 'inicio' as Modo, aviso: null as Interactivo, zona: '', t: 0,
    rayo: 0, proximoRayo: 3, rayoX: W0 / 2, rayoSemilla: 1, fundido: 0, vioBalcon: false, vioHM: false, msDibujo: 0, bajoEscala: false, sinMira: false,
  });

  const [terminal, setTerminal] = useState<Terminal | null>(null);
  /** Abre una sección del sitio en una terminal dentro del mundo (las externas, en otra pestaña). */
  const ir = useCallback((href: string, externo?: boolean, titulo = '') => {
    if (externo) { document.exitPointerLock?.(); window.open(href, '_blank', 'noopener'); return; }
    document.exitPointerLock?.();
    st.current.modo = 'terminal'; st.current.teclas.clear(); setModo('terminal');
    setTerminal({ titulo: titulo || href, href });
  }, []);
  /** Salir del mundo hacia la página normal (desde la terminal). */
  const salirA = useCallback((href: string) => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (stage) stage.navigate(href); else router.push(href);
  }, [router, stage]);

  const avisar = useCallback((m: string, ms = 3000) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? null : t)), ms);
  }, []);

  /** Cambia de nivel con un fundido a negro. */
  const cambiarNivel = useCallback((nivel: Nivel) => {
    const s = st.current;
    s.fundido = 1;
    s.nivel = nivel;
    if (nivel === 'isla') { Object.assign(s, { x: INICIO_ISLA.x, y: INICIO_ISLA.y, ang: INICIO_ISLA.ang, pitch: 70 }); avisar('» Bajaste al islote. Mira hacia arriba: el faro sigue encendido.'); }
    else { const [x, y] = polar(2.0, 140); Object.assign(s, { x, y, ang: (140 * Math.PI) / 180, pitch: 0 }); avisar('» De vuelta en la linterna.'); }
  }, [avisar]);

  // ── Recursos ─────────────────────────────────────────────────────
  type Nitida = { img: CanvasImageSource; marco: { x0: number; x1: number; y0: number; y1: number } };
  type CeldaCasa = { tex: ReturnType<typeof texturasCasa>; i: number; j: number };
  const recursos = useRef<{ tex: Texturas; sprites: Sprite[]; lamparas: Tex[]; muro: Map<number, Tex>; nitidas: Record<string, Nitida>; casas: Map<number, CeldaCasa> } | null>(null);
  useEffect(() => {
    const tex = crearTexturas();
    const lamparas = Array.from({ length: 8 }, (_, i) => lampara(i / 7)); // 8 niveles de brillo
    const sprites: Sprite[] = [
      ...OBJETOS.filter((o) => o.sprite !== 'robot' && o.sprite !== 'hm').map((o) => ({
        tipo: 'objeto' as const, nivel: o.nivel, id: o.id, x: o.x, y: o.y, tex: tex.objetos[o.sprite],
        escala: o.sprite === 'escotilla' ? 0.62 : o.sprite === 'pedestal' ? 0.82 : 0.78, alto: o.sprite === 'escotilla' ? 0.19 : o.sprite === 'pedestal' ? 0.09 : 0.11,
        solido: o.solido ?? (o.sprite === 'letrero' || o.sprite === 'escotilla' ? 0 : o.sprite === 'pedestal' ? 0.28 : 0.2), objeto: o,
      })),
      ...comunidad.slice(0, RETRATOS.length).map((h, i) => ({
        tipo: 'retrato' as const, nivel: 'isla' as Nivel, id: `r-${h.u}`, x: RETRATOS[i][0], y: RETRATOS[i][1], tex: retrato(h.av, PALETA), escala: 0.42, alto: -0.06, solido: 0, usuario: h.u,
      })),
      { tipo: 'lampara', nivel: 'linterna', id: 'lampara', x: CX, y: CY, tex: lamparas[4], escala: 1.35, alto: -0.17, solido: 0 },
    ];
    const muro = new Map<number, Tex>();
    const nitidas: Record<string, Nitida> = {};
    // El Barrio: levanta las casitas en sus parcelas (muros 'C') y pone el buzón con el nombre y el jardín al frente.
    const validas = casas.filter((c) => PARCELAS[c.parcela]);
    const ocupadas = levantarCasas(validas.map((c) => c.parcela));
    for (const p of PARCELAS) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const k = (p.y + j) * ANCHO + p.x + i; TIPO[k] = MAPA[p.y + j][p.x + i] === 'C' ? 4 : 8; }
    PISO_CASA.fill(0);
    const casasTex = new Map<number, CeldaCasa>();
    for (const c of validas) {
      const p = PARCELAS[c.parcela], d = leerDiseno(c.d), t = texturasCasa(d, c.u, c.av);
      for (const [k, v] of ocupadas) if (v.parcela === c.parcela) casasTex.set(k, { tex: t, i: v.i, j: v.j });
      sprites.push({ tipo: 'retrato', nivel: 'isla', id: `casa-${c.u}`, x: p.x + 0.35, y: p.y + 2.55, tex: buzon(d), escala: 0.55, alto: 0.5 - 0.55 / 2, solido: 0.15, usuario: c.u, casa: true });
      d.objetos.forEach(([k, gc, gf], n) => { // adornos en los huecos del jardín
        const a = adorno(k), h = posHueco(gc, gf); if (!a) return;
        sprites.push({ tipo: 'retrato', nivel: 'isla', id: `adorno-${c.u}-${n}`, x: p.x + h.x, y: p.y + h.y, tex: a.tex, escala: a.escala, alto: 0.5 - a.escala / 2, solido: a.solido });
      });
      if (d.suelo) for (const [cx, cy] of [[0, 2], [1, 2], [2, 2], [2, 0], [2, 1]]) PISO_CASA[(p.y + cy) * ANCHO + p.x + cx] = d.suelo; // frente y pasillo
      if (c.premio) sprites.push({ tipo: 'retrato', nivel: 'isla', id: `trofeo-${c.u}`, x: p.x + 0.12, y: p.y + 2.3, tex: trofeo(), escala: 0.45, alto: 0.5 - 0.45 / 2, solido: 0.1 });
      if (d.cerca) { const ct = cerca(d); for (const dx of [0.25, 0.75, 1.25, 1.75]) sprites.push({ tipo: 'retrato', nivel: 'isla', id: `cerca-${c.u}-${dx}`, x: p.x + dx, y: p.y + 2.95, tex: ct, escala: 0.5, alto: 0.25, solido: 0 }); }
    }
    recursos.current = { tex, sprites, lamparas, muro, nitidas, casas: casasTex };
    /** Objeto alto con textura propia (no 64×64): se para en el piso y mide `alto` unidades. */
    const agregar = (o: Objeto, dib: Dibujo | Dibujo[], alto: number) => {
      const cuadros = Array.isArray(dib) ? dib : [dib];
      sprites.push({ tipo: 'objeto', nivel: o.nivel, id: o.id, x: o.x, y: o.y, tex: cuadros[0].tex, tw: cuadros[0].tw, th: cuadros[0].th,
        anim: cuadros.length > 1 ? cuadros.map((c) => c.tex) : undefined, fase: o.x * 1.7 + o.y,
        escala: alto, alto: 0.5 - alto / 2 - (o.elev ?? 0), solido: o.solido ?? 0.3, objeto: o });
    };
    // Isla del HackMeThon: piezas con texto, logos e imagen (se dibujan cuando la fuente pixel ya cargó).
    let vivo = true;
    (async () => {
      const css = getComputedStyle(document.documentElement);
      const fPixel = css.getPropertyValue('--font-pixel').trim() || 'monospace', fMono = css.getPropertyValue('--font-mono').trim() || 'monospace';
      await Promise.all([document.fonts?.load(`8px ${fPixel}`), document.fonts?.load(`8px ${fMono}`)].map((p) => p?.catch(() => null)));
      const cartel = await new Promise<HTMLImageElement | null>((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = '/mundo3d/cartel-hd.webp'; });
      if (!vivo) return;
      const { dibujos, muro: celdas, nitidas: hd } = crearIslaHM(equiposHM, fPixel, fMono, cartel);
      Object.assign(nitidas, hd);
      for (const o of OBJETOS) if (o.sprite === 'hm' && o.dibujo && dibujos[o.dibujo]) agregar(o, dibujos[o.dibujo], o.alto ?? 1);
      for (let x = MURO.x0, i = 0; x <= MURO.x1; x++, i++) if (celdas[i]) muro.set(MURO.y * ANCHO + x, celdas[i].tex);
    })();
    // Escultura del robot (public/mundo3d/robot.png, hecha con pixel art de la imagen del evento): textura alta que se carga aparte.
    const robot = OBJETOS.find((o) => o.sprite === 'robot');
    if (robot) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
        const datos = new Uint32Array(g.getImageData(0, 0, img.width, img.height).data.buffer.slice(0));
        const alto = 2.6; // unidades de mundo: más alto que una persona, más bajo que el pilar
        agregar({ ...robot, solido: 0.45 }, { tex: datos, tw: img.width, th: img.height }, alto);
      };
      img.src = '/mundo3d/robot.png';
    }
    return () => { vivo = false; };
  }, [comunidad, equiposHM, casas]);

  useEffect(() => {
    setTactil(window.matchMedia('(pointer: coarse)').matches);
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data }) => {
      const uid = data.session?.user.id;
      if (!uid) return;
      const { data: p } = await supabase.from('perfiles').select('usuario, avatar').eq('id', uid).maybeSingle();
      if (p) setYo({ u: p.usuario, av: p.avatar });
    });
  }, []);
  useEffect(() => { tactilRef.current = tactil; }, [tactil]);

  // ── Motor ────────────────────────────────────────────────────────
  useEffect(() => {
    const cv = canvas.current!;
    const E = escala, B = Math.round(E); // B: tamaño entero de los detalles que van pixel a pixel (mira, minimapa)
    // Hasta dónde vale la pena subir: no más pixeles de los que tiene la pantalla, y 2× como máximo en táctil.
    const tope = E === 1 ? 1 : Math.max(1.5, Math.min(tactilRef.current ? 2 : 3, Math.ceil((cv.clientWidth * (window.devicePixelRatio || 1) * 2) / W0) / 2));
    const W = Math.round(W0 * E), H = Math.round(H0 * E);
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    const ctx = cv.getContext('2d')!;
    const lienzoTexto = capa.current!;
    const tctx = lienzoTexto.getContext('2d')!;
    let k = 1; // pixeles reales por pixel del mundo
    // Parte del mundo que de verdad se ve (en celular y pantalla completa se recorta para llenar) y lo que tapa la barra de abajo.
    const vis = { x0: 0, x1: W0, y0: 0, y1: H0, abajo: 14 };
    const ajustarCapa = () => {
      const r = { width: cv.clientWidth, height: cv.clientHeight }; // sin el zoom de la transición entre páginas
      const esc = Math.max(r.width / W0, r.height / H0) || 1;
      vis.x0 = W0 / 2 - r.width / esc / 2; vis.x1 = W0 / 2 + r.width / esc / 2;
      vis.y0 = H0 / 2 - r.height / esc / 2; vis.y1 = H0 / 2 + r.height / esc / 2;
      // La barra de abajo y, encima de ella, el botón de acción ([E] Usar…): la ficha queda arriba de los dos.
      vis.abajo = ((((wrap.current?.querySelector('.u3d-hud') as HTMLElement | null)?.offsetHeight ?? 40) + 40) / esc);
      const nk = Math.max(1, Math.min(8, Math.round(Math.max(r.width / W0, r.height / H0) * (window.devicePixelRatio || 1))));
      if (nk !== k || lienzoTexto.width !== W0 * nk) { k = nk; lienzoTexto.width = W0 * nk; lienzoTexto.height = H0 * nk; }
    };
    ajustarCapa();
    const vigia = new ResizeObserver(ajustarCapa);
    let adentroFaroAhora = false;
    vigia.observe(cv);
    const img = ctx.createImageData(W, H);
    const buf = new Uint32Array(img.data.buffer);
    const zbuf = new Float64Array(W);
    const cielo = new Uint8Array(W * H);    // se ve el cielo
    const afuera = new Uint8Array(W * H);   // se ve el exterior (cielo, mar, islote): ahí cae la lluvia
    const angCol = new Float64Array(W);
    for (let x = 0; x < W; x++) angCol[x] = Math.atan((2 * x / W - 1) * FOV);
    const prof = new Float32Array(W * H);   // profundidad por pixel (objetos y barandal), para los vidrios
    const vidrio1 = new Float64Array(W), vidrio2 = new Float64Array(W);
    const s = st.current;
    const azar = rnd(77);
    // Fuente pixel del sitio para los letreros (next/font le pone un nombre interno: se lee de la variable CSS).
    const css = getComputedStyle(document.documentElement);
    const fPixel = css.getPropertyValue('--font-pixel').trim() || 'monospace';
    const fMono = css.getPropertyValue('--font-mono').trim() || 'monospace';
    document.fonts?.load(`8px ${fPixel}`).catch(() => {});
    /** Nombre corto de cada objeto (lo que va en su letrero). */
    const nombreDe = (sp: Sprite) => sp.objeto ? (sp.objeto.etiqueta.split(' · ')[1] ?? sp.objeto.etiqueta).replace(' @undefinedcuu', '') : sp.usuario ? `@${sp.usuario}` : '';
    const gotas = Array.from({ length: 110 }, () => ({ x: azar() * W0, y: azar() * H0, v: 1.6 + azar() * 1.4, l: 3 + ((azar() * 5) | 0) }));
    const gotasVidrio = new Uint8Array(4096).map(() => (azar() < 0.018 ? 1 : 0)); // gotas pegadas al vidrio
    let raf = 0;
    let antes = performance.now();
    let cuadros = 0, sumaMs = 0, nCuadro = 0;

    const tipo = (x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      return xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO ? 0 : TIPO[yi * ANCHO + xi];
    };
    const niebla = (c: number, d: number, dentro: boolean) => {
      const f = Math.min(1, d / (dentro ? 9 : 17));
      const k = f * f, q = 1 - k, n = dentro ? OSCURO : TORMENTA;
      return (0xff000000 | ((((c >>> 16) & 255) * q + n[2] * k) << 16) | ((((c >>> 8) & 255) * q + n[1] * k) << 8) | ((c & 255) * q + n[0] * k)) >>> 0;
    };
    /**
     * Color del mar en un punto (tres ondas que se cruzan, crestas y espuma en la orilla).
     * `fino` baja con la distancia: de lejos, las ondas finas se promedian (evita bloques). `celda` es -1 fuera del mapa.
     */
    const olas = (fx: number, fy: number, t: number, fino: number, celda: number) => {
      const w = sen(fx * 1.1 + t * 1.1) * (1 - fino) * 1.4 + (sen(fx * 4.3 + t * 2.1) + sen(fy * 3.7 - t * 1.6 + fx * 0.8) + 0.7 * sen((fx - fy) * 6.1 + t * 2.9)) * fino;
      let r = 18 + w * 6, g = 15 + w * 4, b = 40 + w * 11;
      if (w > 1.5) { const k = Math.min(1, (w - 1.5) / 0.9); r += 55 * k; g += 42 * k; b += 70 * k; }
      if (celda >= 0 && ORILLA[celda] && sen(fx * 9 + t * 3) * sen(fy * 9 - t * 2.2) > 0.35) { r = r * 0.4 + 120; g = g * 0.4 + 105; b = b * 0.4 + 150; }
      return (0xff000000 | (Math.max(0, b) << 16) | (Math.max(0, g) << 8) | Math.max(0, r)) >>> 0;
    };
    const mar = (fx: number, fy: number, t: number, d = 0) => {
      const xi = Math.floor(fx), yi = Math.floor(fy);
      return olas(fx, fy, t, 1 / (1 + d * 0.12), xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO ? -1 : yi * ANCHO + xi);
    };
    /** El islote visto en un punto del suelo (mar, roca, muelle o el techo del faro). */
    const suelo = (fx: number, fy: number, t: number, tex: Texturas, d: number) => {
      const tp = tipo(fx, fy);
      if (tp === 0) return mar(fx, fy, t, d);
      const tx = ((fx - Math.floor(fx)) * T) & 63, ty = ((fy - Math.floor(fy)) * T) & 63;
      if (tp === 4 || tp === 1) return tex.paredes.F[ty * T + tx];
      const pc = tp === 8 ? PISO_CASA[Math.floor(fy) * ANCHO + Math.floor(fx)] : 0;
      return (pc ? TEX_SUELOS[pc]! : tex.suelos[SUELO_CHAR[tp]])[ty * T + tx];
    };
    // Cielo panorámico: la columna de la textura depende solo de x (una vez por cuadro) y la fila solo de y.
    const brA = new Float64Array(4), brD = new Float64Array(4), brM = new Float64Array(4), brS = new Float64Array(4);
    const cieloU = new Int32Array(W);
    const prepararCielo = (nubes: number) => {
      for (let i = 0; i < W; i++) cieloU[i] = ((((((s.ang + angCol[i]) / (Math.PI * 2)) * CIELO_W + nubes) % CIELO_W) + CIELO_W) % CIELO_W) | 0;
    };
    /** Índice donde empieza, en la textura del cielo, la fila que toca a la fila y de la pantalla. */
    const filaCielo = (y: number, hz: number) => Math.min(CIELO_H - 1, Math.max(0, (((y - hz + H * 0.95) / (H * 0.95)) * CIELO_H) | 0)) * CIELO_W;

    /** El visitante es un círculo; se revisa contra la geometría real (círculos en la linterna, celdas en el islote). */
    const RADIO = 0.2;
    const libre = (x: number, y: number) => {
      if (s.nivel === 'linterna') { if (!caminableLinterna(x, y, RADIO)) return false; }
      else {
        // 8 puntos del contorno + centro: no se atora en esquinas ni choca antes de tiempo.
        if (!caminable(x, y)) return false;
        for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; if (!caminable(x + Math.cos(a) * RADIO, y + Math.sin(a) * RADIO)) return false; }
      }
      for (const sp of recursos.current!.sprites) if (sp.nivel === s.nivel && sp.solido && (sp.x - x) ** 2 + (sp.y - y) ** 2 < (sp.solido + RADIO) ** 2) return false;
      return true;
    };
    /** Avanza en pasos cortos; si choca, se desliza por la pared en lugar de detenerse. */
    const mover = (dx: number, dy: number) => {
      const pasos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.05));
      const px = dx / pasos, py = dy / pasos;
      for (let i = 0; i < pasos; i++) {
        if (libre(s.x + px, s.y + py)) { s.x += px; s.y += py; }
        else if (px && libre(s.x + px, s.y)) s.x += px;
        else if (py && libre(s.x, s.y + py)) s.y += py;
        else break;
      }
    };

    const actualizar = (dt: number) => {
      const k = s.teclas;
      const correr = k.has('correr') ? 1.7 : 1;
      let avance = (k.has('adelante') ? 1 : 0) - (k.has('atras') ? 1 : 0) - s.palanca.y;
      let lateral = (k.has('der') ? 1 : 0) - (k.has('izq') ? 1 : 0) + s.palanca.x;
      s.ang += ((k.has('girarDer') ? 1 : 0) - (k.has('girarIzq') ? 1 : 0)) * 2.4 * dt + s.giroMouse + s.giroTactil;
      s.pitch = Math.max(PITCH_MIN, Math.min(150, s.pitch + s.pitchMouse + s.pitchTactil + ((k.has('mirarArriba') ? 1 : 0) - (k.has('mirarAbajo') ? 1 : 0)) * 140 * dt));
      s.giroMouse = 0; s.giroTactil = 0; s.pitchMouse = 0; s.pitchTactil = 0;
      const n = Math.hypot(avance, lateral);
      if (n > 1) { avance /= n; lateral /= n; }
      const v = (s.nivel === 'linterna' ? 2.2 : 3) * correr * dt, cx = Math.cos(s.ang), cy = Math.sin(s.ang);
      if (avance || lateral) {
        mover((cx * avance - cy * lateral) * v, (cy * avance + cx * lateral) * v);
        s.paso += dt * 9 * correr; s.bob = Math.sin(s.paso) * 2;
      } else s.bob *= 0.85;

      const z = s.nivel === 'linterna' ? (enBalcon(s.x, s.y) ? 'Balcón del faro' : 'Linterna del faro') : zonaEn(s.x, s.y);
      if (z !== s.zona) {
        if (z === 'Balcón del faro' && !s.vioBalcon) { s.vioBalcon = true; avisar('» Saliste al balcón. Asómate por el barandal y mira hacia abajo: ahí está el islote.', 4500); }
        if (z === 'Isla del HackMeThon' && !s.vioHM) { s.vioHM = true; avisar('» La isla del HackMeThon: un pilar por cada edición. Acércate al pedestal para ver su historia.', 4500); }
        s.zona = z; setZona(z);
      }

      // Lo que tienes enfrente
      let mejor: Interactivo = null, mejorD = 1.8;
      const mira = (x: number, y: number) => {
        const d = Math.hypot(x - s.x, y - s.y);
        let a = Math.atan2(y - s.y, x - s.x) - s.ang;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        return d < mejorD && Math.abs(a) < 0.55 ? d : 0;
      };
      for (const sp of recursos.current!.sprites) {
        if (sp.nivel !== s.nivel || sp.tipo === 'lampara' || (!sp.objeto && !sp.usuario)) continue; // plantas, cercas y mascotas: solo decoran
        const d = mira(sp.x, sp.y);
        if (!d) continue;
        mejorD = d;
        if (sp.objeto) {
          const o = sp.objeto;
          mejor = o.accion
            ? { etiqueta: `Usar ${o.etiqueta}`, accion: () => cambiarNivel(o.accion === 'bajar' ? 'isla' : 'linterna') }
            : { etiqueta: `Usar ${o.etiqueta}${o.externo ? ' ↗' : ''}`, accion: () => ir(o.href ?? '/', o.externo, o.etiqueta.split(' · ')[1] ?? o.etiqueta) };
        } else if (sp.casa && sp.usuario === yoRef.current) { mejor = { etiqueta: 'Editar tu casita', accion: () => ir('/cuenta/casita', false, 'Tu casita') }; }
        else { const u = sp.usuario!; mejor = { etiqueta: sp.casa ? `Visitar la casita de @${u}` : `Ver el retrato de @${u}`, accion: () => ir(sp.casa ? `/barrio/${u}` : `/hackers/${u}`, false, `@${u}`) }; }
      }
      mejorD = Math.max(mejorD, 2.2);
      if (s.nivel === 'isla' && mira(CX, CY)) mejor = { etiqueta: 'Subir por la escalera a la linterna', accion: () => cambiarNivel('linterna') };
      if (mejor?.etiqueta !== s.aviso?.etiqueta) { s.aviso = mejor; setAviso(mejor); }
    };

    // ── Linterna: piso/cielo con dos planos (linterna y el islote muy abajo), vidrios y barandal circulares
    const dibujarLinterna = (hz: number, dirX: number, dirY: number, planeX: number, planeY: number, tex: Texturas, t: number, nubes: number) => {
      const rdx0 = dirX - planeX, rdy0 = dirY - planeY, rdx1 = dirX + planeX, rdy1 = dirY + planeY;
      const escalaAbajo = OJO_LINTERNA / 0.5;
      const RV2 = R_VIDRIO * R_VIDRIO, RG2 = R_GALERIA * R_GALERIA, RGB2 = (R_GALERIA - 0.12) * (R_GALERIA - 0.12);
      for (let y = 0; y < H; y++) {
        const p = y - hz, fila = y * W;
        const fc = filaCielo(y, hz), sky = tex.cielo;
        if (p === 0) { for (let x = 0; x < W; x++) { buf[fila + x] = sky[fc + cieloU[x]]; cielo[fila + x] = 1; afuera[fila + x] = 1; } continue; }
        const d = (0.5 * H) / Math.abs(p);
        const sx = (d * (rdx1 - rdx0)) / W, sy = (d * (rdy1 - rdy0)) / W;
        let fx = s.x + d * rdx0, fy = s.y + d * rdy0;
        // La distancia es la misma en toda la fila: la bruma de cada superficie se calcula una vez.
        const d0 = d * escalaAbajo;
        if (p < 0) bruma(d * 1.4, true, brD); else { bruma(d * 1.2, true, brD); bruma(d, false, brA); bruma(d0 * 0.5, false, brM); }
        const bordeGaleria = p > 0 ? mezcla(0xff2a2236, brA) : 0;
        for (let x = 0; x < W; x++, fx += sx, fy += sy) {
          const ex = fx - CX, ey = fy - CY, r2 = ex * ex + ey * ey, i = fila + x;
          if (p < 0) {
            if (r2 < RV2) { buf[i] = mezcla(tex.cupula[(((fy - Math.floor(fy)) * T) & 63) * T + (((fx - Math.floor(fx)) * T) & 63)], brD); cielo[i] = 0; afuera[i] = 0; }
            else { buf[i] = sky[fc + cieloU[x]]; cielo[i] = 1; afuera[i] = 1; }
          } else if (r2 < RV2) {
            buf[i] = mezcla(tex.rejilla[(((fy - Math.floor(fy)) * T) & 63) * T + (((fx - Math.floor(fx)) * T) & 63)], brD); cielo[i] = 0; afuera[i] = 0;
          } else if (r2 < RG2) {
            // Galería (y su borde)
            buf[i] = r2 > RGB2 ? bordeGaleria : mezcla(tex.galeria[(((fy - Math.floor(fy)) * T) & 63) * T + (((fx - Math.floor(fx)) * T) & 63)], brA);
            cielo[i] = 0; afuera[i] = 1;
          } else {
            // El islote y el mar, muy abajo
            const gx = s.x + (fx - s.x) * escalaAbajo, gy = s.y + (fy - s.y) * escalaAbajo;
            buf[i] = mezcla(suelo(gx, gy, t, tex, d0), brM); cielo[i] = 0; afuera[i] = 1;
          }
        }
      }
      // Barandal: intersección exacta del rayo con el círculo (siempre estás dentro de él).
      // Si estás en el balcón y la linterna queda entre tú y el barandal del otro lado, ese tramo no se ve.
      const ox = s.x - CX, oy = s.y - CY;
      const c0 = ox * ox + oy * oy;
      for (let x = 0; x < W; x++) {
        const cam = (2 * x) / W - 1;
        const rx = dirX + planeX * cam, ry = dirY + planeY * cam;
        const a = rx * rx + ry * ry, b = ox * rx + oy * ry;
        zbuf[x] = Infinity;
        // Vidrio: dos cortes posibles (entrada y salida del cilindro)
        const dv = b * b - a * (c0 - R_VIDRIO * R_VIDRIO);
        vidrio1[x] = vidrio2[x] = -1;
        if (dv > 0) { const q = Math.sqrt(dv); vidrio1[x] = (-b - q) / a; vidrio2[x] = (-b + q) / a; }
        if (vidrio1[x] > 0.05) continue; // desde el balcón, la linterna tapa el barandal de atrás
        const tB = (-b + Math.sqrt(b * b - a * (c0 - R_BARANDAL * R_BARANDAL))) / a;
        if (tB < 1.1) continue; // recargado en el barandal: queda debajo de la vista
        const alto = H / tB, base = hz + alto / 2, tope = base - alto * 0.42;
        const ang = Math.atan2(oy + ry * tB, ox + rx * tB);
        const poste = ((ang / (Math.PI * 2)) * 72 + 72) % 1 < 0.18;
        const cB = niebla(0xff4a3a5a, tB, false);
        for (let y = Math.max(0, tope | 0); y <= Math.min(H - 1, base | 0); y++) {
          const u = (base - y) / alto;
          if (!(poste || u > 0.36 || (u > 0.18 && u < 0.22))) continue;
          const k = y * W + x;
          buf[k] = cB; afuera[k] = 0; cielo[k] = 0; prof[k] = tB;
        }
      }
    };

    /** Vidrios de la linterna (se pintan al final para respetar la profundidad de los objetos de adentro). */
    const dibujarVidrios = (hz: number, dirX: number, dirY: number, planeX: number, planeY: number, t: number) => {
      const ox = s.x - CX, oy = s.y - CY;
      for (let x = 0; x < W; x++) {
        const cam = (2 * x) / W - 1;
        const rx = dirX + planeX * cam, ry = dirY + planeY * cam;
        for (const tV of [vidrio2[x], vidrio1[x]]) { // primero el de atrás, luego el de adelante
          if (tV <= 0.05) continue;
          const deAfuera = tV === vidrio1[x];
          const alto = H / tV, base = hz + alto / 2, tope = base - alto * (deAfuera ? 1.45 : 1);
          const ang = Math.atan2(oy + ry * tV, ox + rx * tV);
          const panel = ((ang / (Math.PI * 2)) * PANELES + PANELES) % 1;
          const dPuerta = Math.abs(Math.atan2(Math.sin(ang - PUERTA_BALCON), Math.cos(ang - PUERTA_BALCON)));
          const puerta = dPuerta < ANCHO_PUERTA + 0.03;
          const marcoV = panel < 0.05 || panel > 0.95 || (Math.abs(dPuerta - ANCHO_PUERTA - 0.03) < 0.02);
          const col = ((ang / (Math.PI * 2)) * 1024 + 1024) & 1023;
          for (let y = Math.max(0, tope | 0); y <= Math.min(H - 1, base | 0); y++) {
            const k = y * W + x;
            if (prof[k] < tV) continue; // algo más cerca (la lámpara, un mueble)
            const u = (base - y) / alto;
            if (u > 1) { // techo de la linterna visto desde el balcón
              buf[k] = niebla(u > 1.38 ? 0xff1a2a3a : (((u * 20) | 0) % 2 ? 0xff18243a : 0xff20304a), tV, false); afuera[k] = 0; cielo[k] = 0; prof[k] = tV;
              continue;
            }
            if (marcoV || u < 0.06 || u > 0.94 || (!puerta && Math.abs(u - 0.5) < 0.012)) {
              buf[k] = niebla(u < 0.06 ? 0xff1a2a3a : puerta && u > 0.94 ? 0xff3a5aba : 0xff1e1a26, tV, true); afuera[k] = 0; cielo[k] = 0; prof[k] = tV;
              continue;
            }
            if (puerta) continue; // la puerta está abierta: no hay vidrio
            const c = buf[k];
            // Tinte azulado del vidrio + gotas pegadas que resbalan despacio
            let r = (c & 255) * 0.82 + 8, g = ((c >>> 8) & 255) * 0.85 + 10, bb = ((c >>> 16) & 255) * 0.88 + 22;
            if (gotasVidrio[(col + ((((u * 90) | 0) - ((t * 4) | 0)) * 131)) & 4095]) { r += 26; g += 26; bb += 38; }
            buf[k] = (0xff000000 | (Math.min(255, bb) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
          }
        }
      }
    };

    // ── Islote: piso/mar/cielo y muros por celdas
    const suelosTp: Tex[] = [];
    const dibujarIsla = (hz: number, dirX: number, dirY: number, planeX: number, planeY: number, tex: Texturas, t: number, nubes: number) => {
      const adentroFaro = tipo(s.x, s.y) === 1;
      const R = recursos.current!;
      const sky = tex.cielo;
      for (let i = 0; i < SUELO_CHAR.length; i++) suelosTp[i] = tex.suelos[SUELO_CHAR[i]]; // por tipo de celda (no buscar por letra en cada pixel)
      // Primero los muros (por columna); después el piso y el cielo rellenan lo que quedó libre, sin calcular lo tapado.
      const afueraMuro = adentroFaro ? 0 : 1;
      const rdx0 = dirX - planeX, rdy0 = dirY - planeY, rdx1 = dirX + planeX, rdy1 = dirY + planeY;
      for (let x = 0; x < W; x++) {
        const cam = (2 * x) / W - 1;
        const rx = dirX + planeX * cam, ry = dirY + planeY * cam;
        let mx = Math.floor(s.x), my = Math.floor(s.y);
        const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry);
        const stx = rx < 0 ? -1 : 1, sty = ry < 0 ? -1 : 1;
        let sdx = rx < 0 ? (s.x - mx) * ddx : (mx + 1 - s.x) * ddx;
        let sdy = ry < 0 ? (s.y - my) * ddy : (my + 1 - s.y) * ddy;
        let lado = 0, n = 0, maxAlto = 0, cerca = Infinity;
        for (let i = 0; i < 90 && n < 3; i++) {
          if (sdx < sdy) { sdx += ddx; mx += stx; lado = 0; } else { sdy += ddy; my += sty; lado = 1; }
          if (mx < 0 || my < 0 || mx >= ANCHO || my >= ALTO) break; // mar abierto
          const ch = MAPA[my][mx];
          if (!adentroFaro && 'FVPIE'.includes(ch)) continue; // desde afuera, el faro se dibuja completo aparte
          if (ch === 'P') { // puerta: solo el dintel; el rayo sigue
            if (!adentroFaro) golpes[n++] = { ch, perp: lado === 0 ? sdx - ddx : sdy - ddy, lado, h: ALTURA_FARO, desde: 1, celda: my * ANCHO + mx };
            continue;
          }
          if (TIPO[my * ANCHO + mx] !== 4) continue;
          const h = adentroFaro && (ch === 'F' || ch === 'V') ? 1 : ch === 'C' ? recursos.current!.casas.get(my * ANCHO + mx)?.tex.h ?? 1 : ALTURA[ch] ?? 1;
          if (h <= maxAlto) continue;
          golpes[n++] = { ch, perp: lado === 0 ? sdx - ddx : sdy - ddy, lado, h, desde: 0, celda: my * ANCHO + mx };
          if (cerca === Infinity) cerca = golpes[n - 1].perp;
          maxAlto = h;
          if (h >= 3 || adentroFaro) break;
        }
        zbuf[x] = cerca;
        for (let g = n - 1; g >= 0; g--) {
          const { ch, perp, lado: ld, h, desde, celda } = golpes[g];
          const alto = H / perp, base = hz + alto / 2, tope = base - alto * h;
          const y0 = Math.max(0, Math.ceil(tope)), y1 = Math.min(H - 1, Math.floor(base - alto * desde));
          let wx = ld === 0 ? s.y + perp * ry : s.x + perp * rx;
          wx -= Math.floor(wx);
          let tx = (wx * T) | 0;
          if ((ld === 0 && rx > 0) || (ld === 1 && ry < 0)) tx = T - tx - 1;
          if (ch === 'H' || ch === 'L') tx = T - tx - 1; // llevan texto o logos: que se lean derecho en las cuatro caras
          // Casitas: x de la textura de izquierda a derecha según quien mira (frente/atrás tienen dos mitades distintas).
          const vista = ld === 1 ? (ry < 0 ? wx : 1 - wx) : (rx > 0 ? wx : 1 - wx);
          const interiorMuro = ch === 'I' || ch === 'E' || adentroFaro;
          const alta = ch === 'F' || ch === 'V' || ch === 'P'; // la torre del faro (lleva la linterna encendida arriba)
          const pilar = ch === 'H';
          const remate = pilar ? tex.pilarTope[TOPE_PILAR.get(celda) ?? ''] : undefined;
          // Todo lo que no cambia de un pixel a otro de la columna: la casita y su cara, la textura y la bruma.
          const cc = ch === 'C' ? R.casas.get(celda) : undefined;
          const cs = cc?.tex.caras;
          const cara = cc && cs ? (ld === 1 ? (ry < 0 ? (cc.i === 0 ? cs.fi : cs.fd) : (cc.i === 1 ? cs.ai : cs.ad))
            : rx > 0 ? (cc.j === 0 ? cs.oi : cs.od) : (cc.j === 1 ? cs.ei : cs.ed)) : undefined;
          const colCara = Math.min(T - 1, (vista * T) | 0);
          const ttMuro = ch === 'P' ? tex.paredes.F : ch === 'L' ? R.muro.get(celda) ?? tex.paredes.H : ch === 'A' || ch === 'C' ? tex.paredes.H : tex.paredes[ch];
          const unaVez = ch === 'L' || ch === 'C'; // muros que se pintan una sola vez a todo lo alto
          const torre = alta && !adentroFaro; // la torre del faro se ve completa desde lejos: menos bruma y un poco más de luz
          const fm = torre ? 1.35 : pilar ? 1.2 : 1;
          bruma(cara ? perp : torre ? perp * 0.45 : pilar ? perp * 0.6 : perp, !cara && !torre && !pilar && interiorMuro, brM);
          for (let y = y0; y <= y1; y++) {
            const u = (base - y) / alto, k = y * W + x;
            let c: number;
            if (alta && u > h - BANDA) {
              // La linterna encendida: no le afecta la bruma (se ve de lejos)
              c = tex.linternaEncendida[Math.min(63, (((h - u) / BANDA) * T) | 0) * T + tx];
              if (u > h - BANDA * 0.9 && u < h - BANDA * 0.16) { buf[k] = c; cielo[k] = 0; afuera[k] = 0; prof[k] = perp; continue; }
            } else if (pilar && remate && u > h - 1) {
              // Remate del pilar con el número de la edición (brilla: no le afecta la bruma)
              c = remate[((((h - u) * T) | 0) & 63) * T + tx];
              buf[k] = ld === 1 ? mult(c, 0.85) : c; cielo[k] = 0; afuera[k] = 0; prof[k] = perp; continue;
            } else {
              // Casita: el frente (sur) lleva puerta y ventana; atrás y los costados, su propia textura.
              if (cara) {
                // Cada mitad de cara, como la ve quien está enfrente (ver lib/mundo3d/casa.ts): el oeste se ve mirando al este y al revés.
                const fila = Math.min(cara.th - 1, Math.max(0, ((1 - u / h) * cara.th) | 0));
                c = cara.tex[fila * T + colCara];
                if (c >>> 24 === 0) continue; // techo a dos aguas y huecos del barandal: se ve lo de atrás
                if (ld === 1) c = mult(c, 0.86);
                buf[k] = mezcla(c, brM); cielo[k] = 0; afuera[k] = 1; prof[k] = perp;
                continue;
              }
              const tt = alta && u > 1 ? tex.paredes.F : ttMuro;
              const vv = unaVez ? 1 - u / h : 1 - (u % 1);
              c = tt[(((vv * T) | 0) & 63) * T + tx];
            }
            if (ld === 1) c = mult(c, 0.74);
            buf[k] = mezcla(fm === 1 ? c : mult(c, fm), brM);
            cielo[k] = 0; prof[k] = perp; afuera[k] = afueraMuro;
          }
        }
      }
      // Piso, mar, techo del faro y cielo: solo donde no quedó un muro (los muros ya dejaron su profundidad en prof).
      const horizonte = niebla(0, 99, false);
      for (let y = 0; y < H; y++) {
        const p = y - hz, fila = y * W;
        if (p === 0) { for (let i = fila; i < fila + W; i++) if (prof[i] === Infinity) { buf[i] = horizonte; cielo[i] = 0; afuera[i] = 1; } continue; }
        const d = (0.5 * H) / Math.abs(p);
        const sx = (d * (rdx1 - rdx0)) / W, sy = (d * (rdy1 - rdy0)) / W;
        let fx = s.x + d * rdx0, fy = s.y + d * rdy0;
        bruma(d, false, brA); bruma(d, true, brD); // la distancia es la misma en toda la fila
        const fc = p < 0 ? filaCielo(y, hz) : 0;
        const fino = 1 / (1 + d * 0.12);
        for (let x = 0; x < W; x++, fx += sx, fy += sy) {
          const i = fila + x;
          if (prof[i] !== Infinity) continue; // ahí hay un muro
          const xi = Math.floor(fx), yi = Math.floor(fy);
          const celda = xi < 0 || yi < 0 || xi >= ANCHO || yi >= ALTO ? -1 : yi * ANCHO + xi;
          const tp = celda < 0 ? 0 : TIPO[celda];
          cielo[i] = 0; afuera[i] = tp === 1 ? 0 : 1;
          if (p < 0) {
            if (tp === 1 || tp === 4) {
              const tx = ((fx - xi) * T) & 63, ty = ((fy - yi) * T) & 63;
              buf[i] = mezcla(tex.techo[ty * T + tx], brD); afuera[i] = 0;
            } else { buf[i] = sky[fc + cieloU[x]]; cielo[i] = 1; }
          } else if (tp === 0 || tp === 4) buf[i] = mezcla(olas(fx, fy, t, fino, celda), brA);
          else {
            const tx = ((fx - xi) * T) & 63, ty = ((fy - yi) * T) & 63;
            const pc = tp === 8 ? PISO_CASA[celda] : 0;
            buf[i] = mezcla((pc ? TEX_SUELOS[pc]! : suelosTp[tp])[ty * T + tx], tp === 1 ? brD : brA);
          }
        }
      }
      if (!adentroFaro) dibujarFaro(hz, dirX, dirY, planeX, planeY, t);
      return adentroFaro;
    };

    /**
     * Haz del faro visto desde el islote: dos conos de luz que salen de la linterna en sentidos opuestos y giran.
     * Se muestrea cada haz a lo largo de su eje, se proyecta cada muestra como un disco suave y se acumula la luz;
     * lo que está más cerca (paredes, el faro, la escultura) lo tapa.
     */
    const luzHaz = new Float32Array(W * H);
    const dibujarHaz = (hz: number, dirX: number, dirY: number, planeX: number, planeY: number, haz: number) => {
      const inv = 1 / (planeX * dirY - dirX * planeY);
      // Rectángulo de pantalla que tocó la luz: solo ahí se aplica y se limpia (el resto del búfer sigue en cero).
      let bx0 = W, bx1 = 0, by0 = H, by1 = 0;
      for (let n = 0; n < 2; n++) {
        const ang = haz + n * Math.PI, ux = Math.cos(ang), uy = Math.sin(ang);
        for (let d = 1.7; d < 48; d += 0.5) {
          const px = CX + ux * d - s.x, py = CY + uy * d - s.y, z = FARO_LUZ_Z - d * 0.035; // baja apenas hacia el horizonte
          const tX = inv * (dirY * px - dirX * py), tY = inv * (-planeY * px + planeX * py);
          if (tY < 0.4) continue;
          const sx = (W / 2) * (1 + tX / tY), sy = hz + ((0.5 - z) * H) / tY;
          const r = Math.min(48 * E, ((0.25 + d * 0.11) * H) / tY);
          if (sx + r < 0 || sx - r >= W || sy + r < 0 || sy - r >= H) continue;
          const fuerza = 0.2 * Math.exp(-d / 26) * Math.min(1, (6 * E) / Math.max(1, r)); // los discos grandes (de cerca) suman menos por pixel
          const x0 = Math.max(0, (sx - r) | 0), x1 = Math.min(W, Math.ceil(sx + r)), y0 = Math.max(0, (sy - r) | 0), y1 = Math.min(H, Math.ceil(sy + r));
          if (x0 < bx0) bx0 = x0; if (x1 > bx1) bx1 = x1; if (y0 < by0) by0 = y0; if (y1 > by1) by1 = y1;
          const r2 = r * r, ir = 1 / r;
          for (let y = y0; y < y1; y++) {
            const dy = y - sy, dy2 = dy * dy, fila = y * W;
            if (dy2 >= r2) continue;
            for (let x = x0; x < x1; x++) {
              const dx = x - sx, q2 = dx * dx + dy2;
              if (q2 >= r2) continue;
              const k = fila + x;
              if (prof[k] < tY) continue; // por pixel: un peñasco bajo no tapa un haz que pasa por arriba
              const q = 1 - Math.sqrt(q2) * ir;
              luzHaz[k] += fuerza * q * q;
            }
          }
        }
      }
      for (let y = by0; y < by1; y++) for (let i = y * W + bx0, fin = y * W + bx1; i < fin; i++) {
        const l = luzHaz[i];
        if (l === 0) continue;
        luzHaz[i] = 0;
        const f = l > 0.85 ? 0.85 : l;
        if (f < 0.005) continue;
        const c = buf[i];
        buf[i] = (0xff000000 | (Math.min(255, ((c >>> 16) & 255) + 170 * f) << 16) | (Math.min(255, ((c >>> 8) & 255) + 225 * f) << 8) | Math.min(255, (c & 255) + 255 * f)) >>> 0;
      }
    };

    /**
     * El faro completo desde afuera: torre cónica a franjas, balcón con barandal, linterna encendida y cúpula roja.
     * Es lo más caro de dibujar (un rayo contra conos por pixel), así que por columna se calcula antes en qué filas
     * puede aparecer cada pieza, y dentro del ciclo por pixel no se crea ningún objeto.
     */
    const pzY0 = new Int32Array(NP), pzY1 = new Int32Array(NP), pzA = new Float64Array(NP), pzC = new Float64Array(NP);
    const brF = new Float64Array(4);
    const dibujarFaro = (hz: number, dirX: number, dirY: number, planeX: number, planeY: number, t: number) => {
      const ox = s.x - CX, oy = s.y - CY, c0 = ox * ox + oy * oy;
      const haz = t * 0.8;
      for (let x = 0; x < W; x++) {
        const cam = (2 * x) / W - 1;
        const rx = dirX + planeX * cam, ry = dirY + planeY * cam;
        const a = rx * rx + ry * ry, b = ox * rx + oy * ry;
        if (c0 - (b * b) / a > FARO_R_MAX * FARO_R_MAX + 0.01 || b > 0 && c0 > FARO_R_MAX * FARO_R_MAX) continue; // el rayo no pasa por el faro
        const ra = Math.sqrt(a);
        // Filas que puede cubrir cada pieza en esta columna: el rayo cruza su cilindro entre tin y tout, y la pieza va de z0 a z1.
        let yDesde = H, yHasta = -1, tCerca = Infinity;
        for (let i = 0; i < NP; i++) {
          pzY0[i] = 1; pzY1[i] = 0;
          const rm2 = PZ_RM[i] * PZ_RM[i], dc = b * b - a * (c0 - rm2);
          if (dc <= 0) continue;
          const sq = Math.sqrt(dc), tout = (-b + sq) / a;
          if (tout <= 0.05) continue;
          const tin = c0 <= rm2 ? 0.05 : Math.max(0.05, (-b - sq) / a);
          const za = PZ_Z0[i] - 0.5, zb = PZ_Z1[i] - 0.5; // la altura del rayo es 0.5 + m·t
          const mMax = zb > 0 ? zb / tin : zb / tout, mMin = za > 0 ? za / tout : za / tin;
          const y0 = Math.max(0, Math.floor(hz - mMax * H) - 1), y1 = Math.min(H - 1, Math.ceil(hz - mMin * H) + 1);
          if (y0 > y1) continue;
          pzY0[i] = y0; pzY1[i] = y1; pzA[i] = PZ_P[i] + 0.5 * PZ_Q[i]; pzC[i] = c0 - pzA[i] * pzA[i];
          if (y0 < yDesde) yDesde = y0;
          if (y1 > yHasta) yHasta = y1;
          if (tin < tCerca) tCerca = tin;
        }
        let base = Infinity;
        for (let y = yDesde; y <= yHasta; y++) {
          const k = y * W + x;
          if (prof[k] <= tCerca) continue; // ya hay algo más cerca que cualquier punto del faro
          const m = -(y - hz) / H; // la altura del rayo crece m por cada unidad de distancia
          let mejorT = Infinity, pieza = -1;
          for (let i = 0; i < NP; i++) {
            if (y < pzY0[i] || y > pzY1[i]) continue;
            const A = pzA[i], B = PZ_Q[i] * m;
            const qa = a - B * B, qb = 2 * (b - A * B), qc = pzC[i];
            // Las dos soluciones (en un cono visto desde abajo, la "cercana" de la fórmula no siempre es la primera): la menor válida.
            let t1: number, t2: number;
            if (Math.abs(qa) < 1e-9) { if (Math.abs(qb) < 1e-9) continue; t1 = t2 = -qc / qb; }
            else { const disc = qb * qb - 4 * qa * qc; if (disc < 0) continue; const sq = Math.sqrt(disc); t1 = (-qb - sq) / (2 * qa); t2 = (-qb + sq) / (2 * qa); if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; } }
            for (let n = 0, tt = t1; n < 2; n++, tt = t2) {
              if (!(tt > 0.05) || tt >= mejorT) continue;
              const z = 0.5 + m * tt;
              if (z < PZ_Z0[i] || z > PZ_Z1[i] || A + B * tt < 0) continue;
              if (PZ_TIPO[i] === 'barandal') { // entre barrotes se ve lo de atrás (la linterna)
                const an = Math.atan2(oy + ry * tt, ox + rx * tt), v = (z - PZ_Z0[i]) / (PZ_Z1[i] - PZ_Z0[i]);
                if (!(((an / (Math.PI * 2)) * 40 + 40) % 1 < 0.16 || v > 0.86 || Math.abs(v - 0.45) < 0.07)) continue;
              }
              mejorT = tt; pieza = i; break;
            }
          }
          if (pieza < 0) continue;
          if (mejorT >= prof[k]) continue; // algo más cerca (una roca, un pilar)
          const px = ox + rx * mejorT, py = oy + ry * mejorT, z = 0.5 + m * mejorT;
          const ang = Math.atan2(py, px);
          const tipoP = PZ_TIPO[pieza];
          // Sombreado de cilindro: más claro de frente, más oscuro en los bordes.
          const rr = Math.sqrt(px * px + py * py) || 1;
          const lam = Math.max(0, -(px * rx + py * ry) / (rr * ra));
          const luz = 0.38 + 0.62 * lam;
          let c: number;
          if (tipoP === 'torre') {
            const puerta = z < 1.7 && difAng(ang - Math.PI / 2) < 0.24;
            // Ventanitas: marco oscuro y vidrio con luz cálida.
            let ventana = 0; // 0 nada · 1 marco · 2 vidrio
            if (z > VEN_ZMIN && z < VEN_ZMAX) for (let j = 0; j < VEN_Z.length; j++) {
              const dz = Math.abs(z - VEN_Z[j]);
              if (dz >= 0.32) continue;
              const da = difAng(ang - VEN_A[j]);
              if (da < 0.075) ventana = Math.max(ventana, da < 0.05 && dz < 0.24 ? 2 : 1);
            }
            if (puerta) c = z > 1.55 ? RGB(60 * luz, 56 * luz, 66 * luz) : 0xff120a0e;
            else if (ventana === 2) c = 0xff78cdff;
            else if (ventana === 1) c = 0xff1a1216;
            else if (z < 0.55) c = RGB(92 * luz, 86 * luz, 104 * luz); // basamento de piedra
            else {
              const roja = Math.floor((z - 0.55) / FRANJA) % 2 === 0;
              let r = roja ? 205 : 236, g = roja ? 38 : 230, bb = roja ? 52 : 236;
              const u = ((ang / (Math.PI * 2)) * 48 + 48) % 1; // para detalles alrededor
              if ((((z - 0.55) * 4) % 1) < 0.07 || (u < 0.04 && Math.floor(z * 4) % 2)) { r *= 0.82; g *= 0.82; bb *= 0.82; } // juntas
              c = RGB(r * luz, g * luz, bb * luz);
            }
          } else if (tipoP === 'balcon') c = RGB(34 * luz + 8, 30 * luz + 8, 40 * luz + 10);
          else if (tipoP === 'barandal') {
            c = 0xff22181c; // barrotes y pasamanos (los huecos ya se descartaron arriba)
          } else if (tipoP === 'linterna') {
            const v = (z - PZ_Z0[pieza]) / (PZ_Z1[pieza] - PZ_Z0[pieza]); // 0 abajo · 1 arriba de la pieza
            const montante = ((ang / (Math.PI * 2)) * 8 + 8) % 1 < 0.08 || v < 0.07 || v > 0.93;
            if (!montante) { // la luz no se apaga con la bruma
              const co = Math.max(0, Math.cos(ang - haz)), brillo = 0.75 + 0.25 * co * co * co * co;
              buf[k] = RGB(255 * brillo, 236 * brillo, 170 * brillo); prof[k] = mejorT; cielo[k] = 0; afuera[k] = 0; continue;
            }
            c = 0xff241a1e;
          } else c = RGB(196 * luz, 34 * luz, 46 * luz); // cúpula y remate, rojos
          bruma(mejorT * 0.45, false, brF);
          buf[k] = mezcla(c, brF); prof[k] = mejorT; cielo[k] = 0;
          if (z < 1) base = Math.min(base, mejorT);
        }
        if (base < zbuf[x]) zbuf[x] = base; // tapa a los objetos que quedan detrás
      }
    };

    /**
     * Letreros sobre cada objeto: nombre de su sección, siempre de frente, tapados por paredes y por la lámpara,
     * y desvanecidos con la distancia. Se dibujan sobre la imagen ya hecha (a 320×200, así se ven pixelados).
     */
    const dibujarLetreros = (dirX: number, dirY: number, planeX: number, planeY: number, hz: number) => {
      const R = recursos.current!;
      // Se dibuja en la capa de texto, con las coordenadas lógicas del mundo (320×200) escaladas por k,
      // aunque la imagen se haya dibujado a E veces eso (modo nítido): zb y pf leen los búferes a su escala.
      const ctx = tctx;
      const W = W0, H = H0;
      hz /= E;
      const zb = (x: number) => zbuf[Math.max(0, Math.min(W0 * E - 1, Math.floor(x * E)))];
      const pf = (x: number, y: number) => prof[Math.max(0, Math.min(H0 * E - 1, Math.floor(y * E))) * W0 * E + Math.max(0, Math.min(W0 * E - 1, Math.floor(x * E)))];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzoTexto.width, lienzoTexto.height);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const inv = 1 / (planeX * dirY - dirX * planeY);
      // Piezas con imagen o texto (el póster, el letrero del arco), nítidas: se repintan en la capa de texto sobre su lugar,
      // solo en las columnas donde nada las tapa, y se desvanecen con la distancia (como la bruma).
      if (s.nivel === 'isla' && !adentroFaroAhora) for (const sp of R.sprites) {
        const n = sp.objeto?.dibujo ? R.nitidas[sp.objeto.dibujo] : undefined;
        if (!n) continue;
        const ox = sp.x - s.x, oy = sp.y - s.y;
        const tX = inv * (dirY * ox - dirX * oy), tY = inv * (-planeY * ox + planeX * oy);
        if (tY <= 0.3 || tY >= 14) continue;
        const tam = (H / tY) * sp.escala, ancho = (tam * (sp.tw ?? T)) / (sp.th ?? T);
        const xa = (W / 2) * (1 + tX / tY) - ancho / 2, ya = hz + (sp.alto * H) / tY - tam / 2;
        const px0 = xa + ancho * n.marco.x0, px1 = xa + ancho * n.marco.x1, py0 = ya + tam * n.marco.y0, py1 = ya + tam * n.marco.y1;
        const fy = Math.max(0, Math.min(H - 1, Math.round((py0 + py1) / 2)));
        ctx.save(); ctx.beginPath();
        let tramo = -1;
        const fin = Math.min(W, Math.ceil(px1));
        for (let x = Math.max(0, Math.floor(px0)); x <= fin; x++) {
          const ve = x < fin && zb(x) >= tY && pf(x, fy) >= tY - 0.05;
          if (ve && tramo < 0) tramo = x;
          if (!ve && tramo >= 0) { ctx.rect(tramo, py0, x - tramo, py1 - py0); tramo = -1; }
        }
        ctx.clip();
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = Math.max(0, Math.min(1, (14 - tY) / 6));
        ctx.drawImage(n.img, px0, py0, px1 - px0, py1 - py0);
        ctx.restore(); ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // delNivel ya viene ordenada de lejos a cerca (la dejó dibujar): de ahí salen los que llevan letrero.
      const lista = conLetrero;
      lista.length = 0;
      for (const sp of delNivel) if (sp.objeto || sp.usuario) lista.push(sp);
      // Solo una ficha abierta a la vez: la del objeto con información más cercano que tengas enfrente.
      let fichaDe: string | undefined;
      for (let i = lista.length - 1; i >= 0 && fichaDe === undefined; i--) {
        const sp = lista[i];
        if (!sp.objeto?.info || !sp.objeto.lejos && sp.objeto.lejos !== undefined) continue;
        const ox = sp.x - s.x, oy = sp.y - s.y, d = Math.hypot(ox, oy);
        if (d < FICHA_CERCA && (ox * dirX + oy * dirY) / (d || 1) > 0.55) fichaDe = sp.id;
      }
      for (const sp of lista) {
        const ox = sp.x - s.x, oy = sp.y - s.y;
        const tX = inv * (dirY * ox - dirX * oy), tY = inv * (-planeY * ox + planeX * oy);
        const info = sp.objeto?.info;
        const lejos = sp.usuario ? 4 : s.nivel === 'linterna' ? 7 : sp.objeto?.lejos ?? (info ? 18 : 10);
        if (!lejos) continue;
        if (tY <= 0.3 || tY > lejos) continue;
        const cx = (W / 2) * (1 + tX / tY);
        const col = Math.round(cx);
        if (col < 0 || col >= W || zb(col) < tY) continue; // detrás de una pared o del vidrio
        // Que no lo tape la lámpara (en la linterna): si la lámpara está entre tú y el objeto, se omite.
        if (s.nivel === 'linterna' && !sp.usuario) {
          const lx = CX - s.x, ly = CY - s.y, ll = Math.hypot(lx, ly), dd = Math.hypot(ox, oy);
          if (ll < dd && Math.abs(lx * oy - ly * ox) / dd < 0.38 && lx * ox + ly * oy > 0) continue;
        }
        const tam = (H / tY) * sp.escala;
        const arriba = hz + (sp.alto * H) / tY - tam / 2 - 6;
        if (info && tY < FICHA_CERCA && sp.id === fichaDe) {
          // Ficha compacta: título y renglones (la acción ya la dice el botón [E] de abajo).
          const alfa = Math.max(0, Math.min(1, (FICHA_CERCA - tY) / 1.2));
          ctx.font = `${FICHA.titulo}px ${fPixel}`;
          const titulo = info.titulo.toUpperCase();
          let w = ctx.measureText(titulo).width;
          ctx.font = `${FICHA.texto}px ${fMono}`;
          // Los renglones largos se parten para que la ficha no pase de FICHA.ancho pixeles del mundo.
          const maximo = Math.min(vis.x1 - vis.x0 - 22, FICHA.ancho);
          const lineas: string[] = [];
          for (const r of info.renglones) {
            let linea = '';
            for (const palabra of r.split(' ')) {
              const prueba = linea ? `${linea} ${palabra}` : palabra;
              if (linea && ctx.measureText(prueba).width > maximo) { lineas.push(linea); linea = palabra; } else linea = prueba;
            }
            if (linea) lineas.push(linea);
          }
          for (const l of lineas) w = Math.max(w, ctx.measureText(l).width);
          w = Math.min(vis.x1 - vis.x0 - 8, Math.ceil(w) + 10);
          const h = FICHA.cabeza + 3 + lineas.length * FICHA.renglon + 2;
          // Arriba del objeto si cabe (debajo de los avisos); si no, abajo de la pantalla para no taparlo.
          const x0 = Math.round(Math.max(vis.x0 + 4, Math.min(vis.x1 - w - 4, cx - w / 2)));
          // Si no cabe arriba del objeto, se pone donde menos lo tape: pegada arriba (debajo de los avisos) o abajo (encima del botón).
          const objArriba = arriba + 6, objAbajo = hz + (sp.alto * H) / tY + tam / 2;
          const yArriba = vis.y0 + 16, yAbajo = vis.y1 - vis.abajo - h - 3;
          const tapaArriba = Math.max(0, yArriba + h - objArriba), tapaAbajo = Math.max(0, objAbajo - yAbajo);
          const y0 = Math.round(arriba - h >= yArriba ? arriba - h : tapaArriba <= tapaAbajo ? yArriba : yAbajo);
          ctx.globalAlpha = alfa * 0.86; ctx.fillStyle = '#0a070c'; ctx.fillRect(x0, y0, w, h);
          ctx.fillStyle = '#fa39ba'; ctx.fillRect(x0, y0, w, FICHA.cabeza); ctx.fillRect(x0, y0 + h - 1, w, 1); ctx.fillRect(x0, y0, 1, h); ctx.fillRect(x0 + w - 1, y0, 1, h);
          ctx.globalAlpha = alfa;
          ctx.font = `${FICHA.titulo}px ${fPixel}`; ctx.fillStyle = '#0a070c'; ctx.fillText(titulo, x0 + w / 2, y0 + FICHA.cabeza / 2 + 0.5);
          ctx.font = `${FICHA.texto}px ${fMono}`; ctx.fillStyle = '#ffd3ee';
          lineas.forEach((r, i) => ctx.fillText(r, x0 + w / 2, y0 + FICHA.cabeza + 3 + FICHA.renglon / 2 + i * FICHA.renglon));
          continue;
        }
        const texto = nombreDe(sp).toUpperCase();
        const fs = sp.usuario ? 5 : tY < 2.2 ? 6.5 : 6;
        ctx.font = `${fs}px ${sp.usuario ? fMono : fPixel}`;
        const w = Math.ceil(ctx.measureText(texto).width) + 6, h = Math.round(fs + 4);
        const x0 = Math.round(cx - w / 2), y0 = Math.round(Math.max(2, arriba - h));
        const alfa = Math.max(0, Math.min(1, (lejos - tY) / 2.5));
        ctx.globalAlpha = alfa * 0.92;
        ctx.fillStyle = '#0a070c'; ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = sp.objeto?.accion ? '#3ddc97' : sp.usuario ? '#4f86ee' : '#fa39ba';
        ctx.fillRect(x0, y0, w, 1); ctx.fillRect(x0, y0 + h - 1, w, 1); ctx.fillRect(x0, y0, 1, h); ctx.fillRect(x0 + w - 1, y0, 1, h);
        ctx.fillRect(Math.round(cx), y0 + h, 1, Math.max(0, Math.min(6, arriba - y0 - h + 6))); // patita hacia el objeto
        ctx.globalAlpha = alfa;
        ctx.fillStyle = sp.objeto?.externo ? '#ffd3ee' : '#ffd3ee';
        ctx.fillText(texto, Math.round(cx), y0 + h / 2 + 0.5);
      }
      // Escalera del islote (subir a la linterna)
      if (s.nivel === 'isla') {
        const ox = CX - s.x, oy = CY - s.y;
        const tX = inv * (dirY * ox - dirX * oy), tY = inv * (-planeY * ox + planeX * oy);
        const col = Math.round((W / 2) * (1 + tX / tY));
        if (tY > 0.3 && tY < 5 && col >= 0 && col < W && zb(col) >= tY - 1) {
          const texto = 'SUBIR A LA LINTERNA';
          ctx.font = `8px ${fPixel}`;
          const w = Math.ceil(ctx.measureText(texto).width) + 8, cx = (W / 2) * (1 + tX / tY), y0 = Math.round(hz - (H / tY) * 0.6);
          ctx.globalAlpha = 0.9; ctx.fillStyle = '#0a070c'; ctx.fillRect(Math.round(cx - w / 2), y0, w, 13);
          ctx.fillStyle = '#3ddc97'; ctx.fillRect(Math.round(cx - w / 2), y0, w, 1); ctx.fillRect(Math.round(cx - w / 2), y0 + 12, w, 1);
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffd3ee'; ctx.fillText(texto, Math.round(cx), y0 + 7);
        }
      }
      ctx.globalAlpha = 1;
    };

    // Medición por tramos del cuadro (solo la usa el banco de pruebas): mundo, halos, sprites, vidrios/haz, clima, imagen, letreros.
    const TRAMOS = ['mundo', 'halos', 'sprites', 'haz', 'clima', 'imagen', 'letreros'];
    const tramos = new Float64Array(TRAMOS.length);
    let midiendo = false, tMarca = 0;
    const marca = (i: number) => { if (!midiendo) return; const ahora = performance.now(); if (i > 0) tramos[i - 1] += ahora - tMarca; tMarca = ahora; };
    const dibujar = () => {
      const R = recursos.current;
      if (!R) return;
      const { tex } = R;
      const t = s.t;
      const dirX = Math.cos(s.ang), dirY = Math.sin(s.ang);
      const planeX = -dirY * FOV, planeY = dirX * FOV;
      const hz = (H / 2 + (s.pitch + s.bob) * E) | 0;
      const nubes = t * 6;
      const haz = t * 0.8; // dirección del haz del faro

      let adentro = false;
      const balcon = s.nivel === 'linterna' && enBalcon(s.x, s.y);
      marca(0);
      prof.fill(Infinity);
      prepararCielo(nubes);
      if (s.nivel === 'linterna') dibujarLinterna(hz, dirX, dirY, planeX, planeY, tex, t, nubes);
      else adentro = dibujarIsla(hz, dirX, dirY, planeX, planeY, tex, t, nubes);
      adentroFaroAhora = adentro;

      marca(1);
      // ── Haz del faro. En la linterna (estás junto a la lámpara): franja que gira en el cielo. En el islote: ver dibujarHaz.
      if (s.nivel === 'linterna') for (let x = 0; x < W; x++) {
        const a = s.ang + angCol[x];
        const d = Math.min(Math.abs(Math.atan2(Math.sin(a - haz), Math.cos(a - haz))), Math.abs(Math.atan2(Math.sin(a - haz - Math.PI), Math.cos(a - haz - Math.PI))));
        if (d > 0.24) continue;
        const k = (1 - d / 0.24) ** 2;
        for (let y = 0; y < H; y++) {
          const i = y * W + x;
          if (!afuera[i]) continue;
          const f = cielo[i] ? k * (0.3 + 0.7 * Math.max(0, Math.min(1, (y - hz + H) / H))) * 0.8 : k * 0.22;
          const c = buf[i];
          buf[i] = (0xff000000 | (Math.min(255, ((c >>> 16) & 255) + 150 * f) << 16) | (Math.min(255, ((c >>> 8) & 255) + 200 * f) << 8) | Math.min(255, (c & 255) + 255 * f)) >>> 0;
        }
      }

      // ── Halo de la linterna (desde el islote): resplandor que crece cuando el haz te apunta
      if (s.nivel === 'isla' && !adentro) {
        const ox = CX - s.x, oy = CY - s.y;
        const inv0 = 1 / (planeX * dirY - dirX * planeY);
        const tX = inv0 * (dirY * ox - dirX * oy), tY = inv0 * (-planeY * ox + planeX * oy);
        if (tY > 1) {
          const sxp = (W / 2) * (1 + tX / tY), syp = hz + ((0.5 - FARO_LUZ_Z) * H) / tY;
          const hacia = Math.atan2(s.y - CY, s.x - CX);
          const dh = Math.min(Math.abs(Math.atan2(Math.sin(hacia - haz), Math.cos(hacia - haz))), Math.abs(Math.atan2(Math.sin(hacia - haz - Math.PI), Math.cos(hacia - haz - Math.PI))));
          const fuerza = 0.35 + 0.65 * Math.max(0, 1 - dh / 0.5) ** 2;
          const rad = (H / tY) * (2.2 + 2.5 * fuerza);
          const rad2 = rad * rad;
          for (let y = Math.max(0, (syp - rad) | 0); y < Math.min(H, syp + rad); y++) for (let x = Math.max(0, (sxp - rad) | 0); x < Math.min(W, sxp + rad); x++) {
            const q2 = (x - sxp) * (x - sxp) + (y - syp) * (y - syp);
            if (q2 >= rad2) continue;
            const q = 1 - Math.sqrt(q2) / rad;
            const f = q * q * fuerza * 0.9, i = y * W + x, c = buf[i];
            buf[i] = (0xff000000 | (Math.min(255, ((c >>> 16) & 255) + 120 * f) << 16) | (Math.min(255, ((c >>> 8) & 255) + 190 * f) << 8) | Math.min(255, (c & 255) + 255 * f)) >>> 0;
          }
        }
      }

      marca(2);
      // ── Sprites del nivel (de lejos a cerca)
      // Solo los de este nivel entran a la lista del cuadro (se reutiliza: no se crea un arreglo por cuadro).
      const lista = delNivel;
      lista.length = 0;
      for (const sp of R.sprites) if (sp.nivel === s.nivel) { sp.dist = (sp.x - s.x) ** 2 + (sp.y - s.y) ** 2; lista.push(sp); }
      lista.sort(masLejosPrimero);
      const inv = 1 / (planeX * dirY - dirX * planeY);
      for (const sp of lista) {
        let textura = sp.anim ? sp.anim[Math.floor(s.t * 1.2 + (sp.fase ?? 0)) % sp.anim.length] : sp.tex;
        if (sp.tipo === 'lampara') {
          // Brilla más cuando el haz apunta hacia ti
          const hacia = Math.atan2(s.y - CY, s.x - CX);
          const d = Math.min(Math.abs(Math.atan2(Math.sin(hacia - haz), Math.cos(hacia - haz))), Math.abs(Math.atan2(Math.sin(hacia - haz - Math.PI), Math.cos(hacia - haz - Math.PI))));
          textura = R.lamparas[Math.round((1 - Math.min(1, d / 1.2)) * 7)];
        }
        const ox = sp.x - s.x, oy = sp.y - s.y;
        const tX = inv * (dirY * ox - dirX * oy), tY = inv * (-planeY * ox + planeX * oy);
        if (tY <= 0.15) continue;
        const cxp = ((W / 2) * (1 + tX / tY)) | 0;
        const tw = sp.tw ?? T, th = sp.th ?? T;
        const tam = ((H / tY) * sp.escala) | 0, ancho = ((tam * tw) / th) | 0;
        const ya = hz + (((sp.alto * H) / tY) | 0) - (tam >> 1), xa = cxp - (ancho >> 1);
        if (tam <= 0 || ancho <= 0 || xa >= W || xa + ancho <= 0 || ya >= H || ya + tam <= 0) continue; // fuera de la pantalla
        const cruda = sp.tipo === 'lampara'; // la lámpara brilla: no le afecta la bruma
        bruma(tY, s.nivel === 'linterna' || tipo(sp.x, sp.y) === 1, brS);
        const yA = Math.max(0, ya), yB = Math.min(H, ya + tam), pasoV = th / tam;
        for (let x = Math.max(0, xa); x < Math.min(W, xa + ancho); x++) {
          if (tY >= zbuf[x]) continue;
          const tx = (((x - xa) * tw) / ancho) | 0;
          let v = (yA - ya) * pasoV;
          for (let y = yA, k = yA * W + x; y < yB; y++, k += W, v += pasoV) {
            const c = textura[(v | 0) * tw + tx];
            if (c >>> 24 === 0) continue;
            buf[k] = cruda ? c : mezcla(c, brS); cielo[k] = 0; afuera[k] = 0; prof[k] = tY;
          }
        }
      }
      marca(3);
      if (s.nivel === 'linterna') dibujarVidrios(hz, dirX, dirY, planeX, planeY, t);
      else if (!adentro) dibujarHaz(hz, dirX, dirY, planeX, planeY, haz);

      marca(4);
      const flash = s.rayo;
      // ── Relámpago: rayo zigzagueante en el cielo
      if (flash > 0.3 && !adentro) {
        const r2 = rnd(s.rayoSemilla);
        // Se traza en pixeles lógicos (320×200) y cada uno se pinta como un bloque de E×E.
        const punto = (px: number, py: number, c: number) => {
          const xa = Math.round(px * E), xb = Math.round((px + 1) * E), ya = Math.round(py * E), yb = Math.min(H, Math.round((py + 1) * E));
          for (let yy = Math.max(0, ya); yy < yb; yy++) for (let xx = Math.max(0, xa); xx < Math.min(W, xb); xx++) {
            const k = yy * W + xx;
            if (cielo[k]) buf[k] = c;
          }
        };
        const tope = Math.min(H0, hz / E);
        let x = s.rayoX;
        for (let y = 0; y < tope; y++) {
          x += (r2() - 0.5) * 3.2;
          const xi = x | 0;
          for (const [dx, c] of [[0, 0xffffffff], [1, 0xffeed3ff], [-1, 0xffba39fa]] as const) punto(xi + dx, y, c);
          if (r2() < 0.04) { let bx = x; for (let j = y; j < Math.min(tope, y + 14); j++) { bx += r2() < 0.5 ? 1 : -1; punto(bx | 0, j, 0xffba39fa); } }
        }
      }
      // ── Lluvia: solo sobre lo que se ve del exterior
      if (!adentro) {
        for (const g of gotas) for (let i = 0; i < g.l * E; i++) for (let w = 0; w < (E + 1) >> 1; w++) {
          const gx = (g.x * E - i * 0.35 + w) | 0, gy = (g.y * E - i) | 0;
          if (gx < 0 || gx >= W || gy < 0 || gy >= H || (!balcon && !afuera[gy * W + gx])) continue;
          const c = buf[gy * W + gx];
          buf[gy * W + gx] = (0xff000000 | ((((c >>> 16) & 255) * 0.72 + 58) << 16) | ((((c >>> 8) & 255) * 0.72 + 46) << 8) | ((c & 255) * 0.72 + 50)) >>> 0;
        }
      }
      // ── Destello del relámpago y fundido entre niveles
      const f = flash * (adentro ? 0.3 : s.nivel === 'linterna' && !balcon ? 0.45 : 0.65);
      const claro = 1 - s.fundido;
      if (f > 0.02 || s.fundido > 0.01) {
        const ar = 140 * f, ag = 80 * f, ab = 150 * f;
        for (let i = 0; i < buf.length; i++) {
          const c = buf[i];
          buf[i] = (0xff000000 | (Math.min(255, (((c >>> 16) & 255) + ab) * claro) << 16) | (Math.min(255, (((c >>> 8) & 255) + ag) * claro) << 8) | Math.min(255, ((c & 255) + ar) * claro)) >>> 0;
        }
      }
      // ── Mira
      if (!s.sinMira) for (let i = -3 * B; i < 4 * B; i++) if (i < -B || i >= 2 * B) for (let j = 0; j < B; j++) { buf[(H / 2 + j) * W + W / 2 + i] = 0xffba39fa; buf[(H / 2 + i) * W + W / 2 + j] = 0xffba39fa; }
      // ── Minimapa (en el islote)
      if (s.mapa && s.nivel === 'isla') {
        const e = B, ox = W - ANCHO * e - 6 * B, oy = 6 * B; // 1 pixel lógico por celda: el mapa ya es de 96×64
        for (let my = 0; my < ALTO; my++) for (let mx = 0; mx < ANCHO; mx++) {
          const tp = TIPO[my * ANCHO + mx];
          for (let j = 0; j < e; j++) for (let i = 0; i < e; i++) {
            const k = (oy + my * e + j) * W + ox + mx * e + i;
            buf[k] = tp === 4 ? 0xff9b55b0 : tp === 0 ? mult(buf[k], 0.4) : tp === 3 || tp === 6 ? 0xff2a2c4a : tp === 5 ? 0xff5a2a6a : tp === 7 ? 0xff6a3a2a : tp === 8 ? 0xff2e3a1f : 0xff46333a;
          }
        }
        const punto = (x: number, y: number, c: number, rr = 1) => {
          const r = rr * B;
          for (let j = -r; j < r; j++) for (let i = -r; i < r; i++) {
            const px = (ox + x * e + i) | 0, py = (oy + y * e + j) | 0;
            if (px >= 0 && py >= 0 && px < W && py < H) buf[py * W + px] = c;
          }
        };
        for (const o of OBJETOS) if (o.nivel === 'isla') punto(o.x, o.y, 0xffee864f);
        punto(s.x, s.y, 0xffffffff, 2);
        for (let i = 1; i < 5; i++) punto(s.x + Math.cos(s.ang) * i * 0.5, s.y + Math.sin(s.ang) * i * 0.5, 0xffeed3ff);
      }
      marca(5);
      ctx.putImageData(img, 0, 0);
      marca(6);
      dibujarLetreros(dirX, dirY, planeX, planeY, hz);
      marca(7);
    };

    const ciclo = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      const girando = document.documentElement.classList.contains('is-staging');
      if (!girando && !document.hidden) {
        s.t += dt;
        s.rayo *= Math.pow(0.04, dt);
        s.fundido = Math.max(0, s.fundido - dt * 1.6);
        if (s.t > s.proximoRayo) {
          s.rayo = 1; s.rayoX = 30 + Math.random() * (W0 - 60); s.rayoSemilla = (Math.random() * 1e9) | 0;
          s.proximoRayo = s.t + (Math.random() < 0.25 ? 0.25 : 5 + Math.random() * 8);
        }
        for (const g of gotas) { g.y += g.v * dt * 160; g.x += dt * 50; if (g.y > H0 + 6) { g.y = -6; g.x = Math.random() * (W0 + 40) - 40; } if (g.x > W0) g.x -= W0; }
        if (s.modo === 'jugando') actualizar(dt);
        // Con la portada, la pausa o una terminal encima, el mundo es solo el fondo: se dibuja un cuadro sí y uno no.
        if (s.modo !== 'jugando' && (nCuadro++ & 1)) { raf = requestAnimationFrame(ciclo); return; }
        const t0 = performance.now();
        dibujar();
        const ms = performance.now() - t0;
        s.msDibujo = s.msDibujo * 0.95 + ms * 0.05;
        // Resolución dinámica (solo en nítido): cada 60 cuadros, después de calentar, se mide y se baja o sube medio paso.
        if (E > 1 && ++cuadros > 30) {
          sumaMs += ms;
          if (cuadros === 90) {
            const prom = sumaMs / 60;
            if (prom > 17 && E > 1.5) { s.bajoEscala = true; setEscala(E - 0.5); }
            else if (prom < 8 && E < tope && !s.bajoEscala) setEscala(E + 0.5);
            cuadros = 30; sumaMs = 0;
          }
        }
      }
      raf = requestAnimationFrame(ciclo);
    };
    raf = requestAnimationFrame(ciclo);
    // Solo en desarrollo: acceso al estado para pruebas (window.__faro).
    if (process.env.NODE_ENV !== 'production') {
      const w = window as unknown as { __faro: typeof s; __faroEscala: (e: number) => void; __faroBanco: (poses: Partial<typeof s>[], n?: number) => number[]; __faroTramos: (pose: Partial<typeof s>, n?: number) => Record<string, number> };
      /** Cuánto se lleva cada tramo del cuadro desde una pose (ms). */
      w.__faroTramos = (pose, n = 40) => {
        Object.assign(s, pose, { rayo: 0, fundido: 0 });
        for (let i = 0; i < 8; i++) dibujar();
        tramos.fill(0); midiendo = true;
        for (let i = 0; i < n; i++) { s.t += 0.016; dibujar(); }
        midiendo = false;
        return Object.fromEntries(TRAMOS.map((k, i) => [k, +(tramos[i] / n).toFixed(2)]));
      };
      w.__faro = s; w.__faroEscala = setEscala;
      /** Dibuja un solo cuadro desde una pose (para capturas y video cuadro por cuadro). */
      (w as unknown as { __faroCuadro: (pose: Partial<typeof s>) => void }).__faroCuadro = (pose) => { Object.assign(s, pose, { rayo: 0, fundido: 0 }); dibujar(); };
      /** Banco de pruebas: milisegundos por cuadro desde cada pose (para comparar optimizaciones). */
      w.__faroBanco = (poses, n = 40) => poses.map((p) => {
        Object.assign(s, p, { rayo: 0, fundido: 0 });
        for (let i = 0; i < 8; i++) dibujar();
        const t0 = performance.now();
        for (let i = 0; i < n; i++) { s.t += 0.016; dibujar(); }
        return +((performance.now() - t0) / n).toFixed(2);
      });
    }
    return () => { cancelAnimationFrame(raf); vigia.disconnect(); };
  }, [avisar, ir, cambiarNivel, escala]);

  // ── Teclado y mouse ──────────────────────────────────────────────
  const fijarModo = useCallback((m: Modo) => { st.current.modo = m; setModo(m); if (m !== 'jugando') st.current.teclas.clear(); }, []);
  const pausar = useCallback(() => { fijarModo('pausa'); document.exitPointerLock?.(); }, [fijarModo]);
  useEffect(() => {
    const s = st.current;
    const abajo = (e: KeyboardEvent) => {
      if (s.modo !== 'jugando' || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = accionDe(e);
      if (!a) return;
      // Se atiende antes que nadie (fase de captura) y no sigue: así ni extensiones ni la búsqueda del navegador se quedan con las letras.
      e.preventDefault(); e.stopPropagation();
      if (a === 'usar') { if (!e.repeat) s.aviso?.accion(); return; }
      if (a === 'mapa') { if (!e.repeat) { s.mapa = !s.mapa; setMapa(s.mapa); } return; }
      if (a === 'pausa') { pausar(); return; }
      s.teclas.add(a);
    };
    const arriba = (e: KeyboardEvent) => { const a = accionDe(e); if (a) s.teclas.delete(a); };
    const mouse = (e: MouseEvent) => {
      if (s.modo !== 'jugando' || document.pointerLockElement !== canvas.current) return;
      s.giroMouse += e.movementX * 0.0028;
      s.pitchMouse -= e.movementY * 0.45;
    };
    const bloqueo = () => { if (!document.pointerLockElement && s.modo === 'jugando' && !tactilRef.current) pausar(); };
    const fuera = () => s.teclas.clear();
    window.addEventListener('keydown', abajo, true); window.addEventListener('keyup', arriba, true);
    window.addEventListener('mousemove', mouse); window.addEventListener('blur', fuera);
    document.addEventListener('pointerlockchange', bloqueo);
    return () => {
      window.removeEventListener('keydown', abajo, true); window.removeEventListener('keyup', arriba, true);
      window.removeEventListener('mousemove', mouse); window.removeEventListener('blur', fuera);
      document.removeEventListener('pointerlockchange', bloqueo);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [pausar]);

  /** Entra a pantalla completa (si se puede) y después bloquea el mouse para mirar. */
  const entrar = async (completa = true) => {
    const primera = st.current.modo === 'inicio';
    fijarModo('jugando');
    if (completa && !document.fullscreenElement && wrap.current?.requestFullscreen) {
      await wrap.current.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* el navegador no lo permite: se queda en la página */ });
    } else wrap.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (!tactil) canvas.current?.requestPointerLock?.()?.catch?.(() => { /* sin pointer lock: se usa el teclado */ });
    if (primera) avisar('» Estás en la linterna del faro. Usa los objetos para recorrer el sitio, o baja por la escotilla.', 5000);
  };
  const cerrarTerminal = useCallback(() => {
    setTerminal(null);
    st.current.modo = 'jugando'; setModo('jugando');
    if (!tactilRef.current) canvas.current?.requestPointerLock?.()?.catch?.(() => {});
    canvas.current?.focus();
  }, []);
  // La página dentro de la terminal puede pedir cerrarse (p. ej. un enlace a /3d), y Esc la cierra.
  useEffect(() => {
    if (!terminal) return;
    const msg = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.tipo === 'u3d-cerrar') cerrarTerminal(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); cerrarTerminal(); } };
    window.addEventListener('message', msg); window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('message', msg); window.removeEventListener('keydown', tecla); };
  }, [terminal, cerrarTerminal]);
  const marco = useRef<HTMLIFrameElement>(null);
  const [rutaTerminal, setRutaTerminal] = useState('');
  // Next cambia de página sin recargar el iframe: se revisa la ruta mientras la terminal está abierta.
  useEffect(() => {
    if (!terminal) { setRutaTerminal(''); return; }
    const id = window.setInterval(() => { try { const r = marco.current?.contentWindow?.location.pathname; if (r && r !== 'blank') setRutaTerminal(r); } catch { /* ignore */ } }, 400);
    return () => window.clearInterval(id);
  }, [terminal]);

  const pantallaCompleta = async () => {
    if (document.fullscreenElement) { await document.exitFullscreen().catch(() => {}); return; }
    await wrap.current?.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    if (st.current.modo === 'jugando' && !tactil) canvas.current?.requestPointerLock?.()?.catch?.(() => {});
  };
  const [completa, setCompleta] = useState(false);
  useEffect(() => {
    const f = () => setCompleta(document.fullscreenElement === wrap.current);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);

  // ── Controles táctiles ───────────────────────────────────────────
  const toques = useRef(new Map<number, { tipo: 'palanca' | 'giro'; x0: number; y0: number; x: number; y: number }>());
  const onTouchStart = (e: React.TouchEvent) => {
    if (st.current.modo !== 'jugando') return;
    const r = wrap.current!.getBoundingClientRect();
    for (const t of Array.from(e.changedTouches)) {
      if ((t.target as HTMLElement).closest('button')) continue;
      toques.current.set(t.identifier, { tipo: t.clientX - r.left < r.width / 2 ? 'palanca' : 'giro', x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY });
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const s = st.current;
    for (const t of Array.from(e.changedTouches)) {
      const k = toques.current.get(t.identifier);
      if (!k) continue;
      if (k.tipo === 'palanca') {
        s.palanca.x = Math.max(-1, Math.min(1, (t.clientX - k.x0) / 50));
        s.palanca.y = Math.max(-1, Math.min(1, (t.clientY - k.y0) / 50));
      } else { s.giroTactil += (t.clientX - k.x) * 0.006; s.pitchTactil -= (t.clientY - k.y) * 0.5; k.x = t.clientX; k.y = t.clientY; }
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (toques.current.get(t.identifier)?.tipo === 'palanca') st.current.palanca = { x: 0, y: 0 };
      toques.current.delete(t.identifier);
    }
  };

  return (
    <div className={`u3d${nitido ? ' u3d--nitido' : ''}`} ref={wrap} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      <canvas ref={canvas} width={W0} height={H0} className="u3d-lienzo" role="img"
        aria-label="Undefined 3D World: la linterna de un faro en medio del océano durante una tormenta, en primera persona. Abajo hay una lista con los mismos destinos."
        onClick={() => modo === 'jugando' && !tactil && canvas.current?.requestPointerLock?.()} />
      <canvas ref={capa} width={W0} height={H0} className="u3d-letreros" aria-hidden="true" />

      {aviso && modo === 'jugando' && (
        <button type="button" className="u3d-aviso" onClick={aviso.accion}>[{tactil ? 'TOCA' : 'E'}] {aviso.etiqueta}</button>
      )}
      {toast && <p className="u3d-toast" role="status">{toast}</p>}

      <div className="u3d-hud" aria-live="polite">
        <span className="u3d-hud-yo">
          {yo ? <PixelAvatar avatar={yo.av} usuario={yo.u} size={30} round={false} /> : <span className="u3d-hud-anon">?</span>}
          <span>{yo ? `@${yo.u}` : 'Visitante'}</span>
        </span>
        <span className="u3d-hud-celda"><small>Lugar</small>{zona}</span>
        <span className="u3d-hud-botones">
          <button type="button" onClick={() => { st.current.mapa = !st.current.mapa; setMapa(st.current.mapa); }} aria-pressed={mapa}>Mapa</button>
          <button type="button" onClick={pantallaCompleta} aria-pressed={completa}>{completa ? 'Salir de pantalla completa' : 'Pantalla completa'}</button>
          {modo === 'jugando' && <button type="button" onClick={pausar}>Pausa</button>}
        </span>
      </div>

      {tactil && modo === 'jugando' && <div className="u3d-tactil" aria-hidden="true"><span>Mover</span><span>Mirar ↔↕</span></div>}

      {terminal && (
        <div className="u3d-terminal" role="dialog" aria-modal="true" aria-label={`Terminal: ${terminal.titulo}`}>
          <div className="u3d-terminal-barra">
            <span className="u3d-terminal-id">Terminal</span>
            <span className="u3d-terminal-titulo">{terminal.titulo}</span>
            <span className="u3d-terminal-ruta">{rutaTerminal || terminal.href}</span>
            <button type="button" onClick={() => marco.current?.contentWindow?.history.back()} aria-label="Atrás">← Atrás</button>
            <button type="button" onClick={() => salirA(rutaTerminal || terminal.href)}>Abrir en la página ↗</button>
            <button type="button" className="u3d-terminal-cerrar" onClick={cerrarTerminal}>Cerrar [Esc]</button>
          </div>
          <iframe
            ref={marco}
            src={terminal.href}
            title={terminal.titulo}
            className="u3d-terminal-pagina"
            onLoad={() => {
              try {
                const w = marco.current?.contentWindow;
                if (!w) return;
                setRutaTerminal(w.location.pathname);
                // Esc dentro de la página también cierra la terminal.
                w.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarTerminal(); });
              } catch { /* otra procedencia: no se puede leer */ }
            }}
          />
        </div>
      )}

      {(modo === 'inicio' || modo === 'pausa') && (
        <div className="u3d-portada">
          <p className="u3d-titulo">El faro</p>
          <p className="u3d-sub">{modo === 'pausa' ? '» Pausa' : '» Una linterna encendida en medio del océano, en plena tormenta. Entra y mira por los vidrios.'}</p>
          <div className="u3d-entrar">
            <button type="button" className="btn btn--accent btn--lg" onClick={() => entrar(true)}>{modo === 'pausa' ? 'Continuar' : 'Entrar al faro'} · pantalla completa</button>
            <button type="button" className="btn btn--ghost" onClick={() => entrar(false)}>{modo === 'pausa' ? 'Continuar' : 'Entrar'} en la página</button>
          </div>
          <button type="button" className="u3d-grafico" onClick={cambiarNitido} aria-pressed={nitido}>
            Gráficos: <b>{nitido ? 'Nítidos' : 'Pixel art'}</b> <span>· cambiar a {nitido ? 'pixel art' : 'nítidos'}</span>
          </button>
          <ul className="u3d-controles">
            {tactil ? (
              <><li><b>Izquierda</b> arrastra para moverte</li><li><b>Derecha</b> arrastra para mirar</li><li><b>Toca el aviso</b> para usar objetos</li></>
            ) : (
              <><li><b>WASD / flechas</b> moverte</li><li><b>Mouse</b> mirar (también arriba y abajo)</li><li><b>E</b> usar</li><li><b>Shift</b> correr</li><li><b>Esc</b> pausa</li></>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
