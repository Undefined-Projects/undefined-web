'use client';

/**
 * Vista 3D de una casita del Barrio (editor de /cuenta/casita). WebGL propio, sin dependencias.
 *
 * Los muros usan exactamente las mismas texturas que el 3D World (lib/mundo3d/casa.ts). Allá la franja del techo
 * se dibuja vertical (es un raycaster); aquí se inclina hacia adentro para formar el techo de verdad, así que de
 * frente se ve igual y desde arriba se ve completo. El jardín, el buzón y la decoración son sprites que miran a la cámara,
 * como en el World.
 *
 * Coordenadas: x hacia el este (0–2), z hacia el sur / la calle (0–2, el frente está en z = 2), y hacia arriba (1 = un piso).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  T, CARAS, adorno, alturaTecho, buzon, cerca, inclinacion, objetoTecho, posHueco, texturaAzotea, texturaChimenea, texturaSuelo, texturaTejas, texturasCasa,
  type DisenoCasa, type IdCara, type Tex,
} from '@/lib/mundo3d/casa';

type Malla = { tex: Tex; tw: number; th: number; repetir?: boolean; datos: number[] };
type Sprite = { tex: Tex; x: number; z: number; y: number; s: number };
type Escena = { mallas: Malla[]; sprites: Sprite[]; h: number };

// ── Geometría ──────────────────────────────────────────────────────
const V = (x: number, y: number, z: number) => [x, y, z] as const;
type P3 = readonly [number, number, number];
const SOL = (() => { const v = [0.45, 0.8, 0.55]; const n = Math.hypot(...v); return v.map((c) => c / n); })();

/** Sombra de una cara según su normal (como el sol de la tarde, del sureste). */
function sombra(a: P3, b: P3, c: P3, centro: P3) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l);
  const m = [(a[0] + b[0] + c[0]) / 3 - centro[0], (a[1] + b[1] + c[1]) / 3 - centro[1], (a[2] + b[2] + c[2]) / 3 - centro[2]];
  if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map((x) => -x); // que apunte hacia afuera
  return 0.55 + 0.5 * Math.max(0, n[0] * SOL[0] + n[1] * SOL[1] + n[2] * SOL[2]);
}

/**
 * Cuadrilátero con textura: esquinas abajo-izq, abajo-der, arriba-der, arriba-izq y sus (u, v).
 * Usa coordenadas proyectivas (q = ancho del borde) para que un trapecio no tuerza la textura.
 */
function quad(out: number[], p: [P3, P3, P3, P3], uv: [number, number][], centro: P3, sh?: number) {
  const s = sh ?? sombra(p[0], p[1], p[3], centro);
  const abajo = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
  const arriba = Math.hypot(p[2][0] - p[3][0], p[2][1] - p[3][1], p[2][2] - p[3][2]);
  const piso = 0.06 * Math.max(abajo, arriba), q = [abajo, abajo, arriba, arriba].map((x) => Math.max(x, piso, 1e-3)); // en una punta (pirámide) no se degenera
  const vert = (i: number) => out.push(p[i][0], p[i][1], p[i][2], uv[i][0] * q[i], uv[i][1] * q[i], q[i], s);
  for (const i of [0, 1, 2, 0, 2, 3]) vert(i);
}

/** Dónde empieza cada mitad de cara (abajo, de izquierda a derecha como la ve quien está enfrente) y hacia dónde es "adentro". */
const MITADES: Record<IdCara, { a: [number, number]; b: [number, number]; dentro: [number, number] }> = {
  fi: { a: [0, 2], b: [1, 2], dentro: [0, -1] }, fd: { a: [1, 2], b: [2, 2], dentro: [0, -1] },
  ai: { a: [2, 0], b: [1, 0], dentro: [0, 1] }, ad: { a: [1, 0], b: [0, 0], dentro: [0, 1] },
  oi: { a: [0, 0], b: [0, 1], dentro: [1, 0] }, od: { a: [0, 1], b: [0, 2], dentro: [1, 0] },
  ei: { a: [2, 2], b: [2, 1], dentro: [-1, 0] }, ed: { a: [2, 1], b: [2, 0], dentro: [-1, 0] },
};

/** Altura del techo en un punto (para parar la chimenea, la antena y la bandera). */
function alturaTechoEn(d: DisenoCasa, x: number, z: number) {
  const p = d.pisos, r = alturaTecho(d) / T, ex = Math.min(x, 2 - x), todo = Math.min(ex, z, 2 - z);
  switch (d.techoEstilo) {
    case 0: return p + r * Math.min(1, todo / 0.35);
    case 1: return p + r * Math.min(1, ex);
    case 2: return p;
    case 3: return p + (r * x) / 2;
    case 4: return p + r * Math.min(1, todo);
    default: return p + r * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, ex)) ** 2));
  }
}

function construir(d: DisenoCasa, usuario: string, avatar: string | null): Escena {
  const { caras, RH } = texturasCasa(d, usuario, avatar, true);
  const p = d.pisos, rh = RH / T, h = p + rh, centro: P3 = [1, h / 2, 1];
  const mallas: Malla[] = [], sprites: Sprite[] = [];
  const esquinas = d.techoEstilo === 0 || d.techoEstilo === 4; // las franjas vecinas también se inclinan: se juntan en las esquinas

  for (const c of CARAS) {
    const { tex, th } = caras[c], m = MITADES[c], datos: number[] = [];
    const [ax, az] = m.a, [bx, bz] = m.b, [nx, nz] = m.dentro, dx = bx - ax, dz = bz - az;
    const vR = RH / th;
    // Muro: vertical, del piso al alero.
    quad(datos, [V(ax, 0, az), V(bx, 0, bz), V(bx, p, bz), V(ax, p, az)], [[0, 1], [1, 1], [1, vR], [0, vR]], centro);
    // Franja del techo: vertical o inclinada hacia adentro (en tiras si es curva).
    const f = inclinacion(d, c[0] as 'f' | 'a' | 'o' | 'e') ?? (() => 0);
    const tiras = d.techoEstilo === 5 ? 8 : d.techoEstilo === 4 ? 6 : 1, izq = c[1] === 'i';
    const punto = (u: number, t: number): P3 => {
      const ins = f(t), enc = esquinas ? ins * (izq ? (u === 0 ? 1 : 0) : u === 1 ? -1 : 0) : 0;
      return V(ax + dx * u + nx * ins + dx * enc, p + rh * t, az + dz * u + nz * ins + dz * enc);
    };
    for (let k = 0; k < tiras; k++) {
      const t0 = k / tiras, t1 = (k + 1) / tiras, v0 = vR * (1 - t0), v1 = vR * (1 - t1);
      quad(datos, [punto(0, t0), punto(1, t0), punto(1, t1), punto(0, t1)], [[0, v0], [1, v0], [1, v1], [0, v1]], centro);
    }
    mallas.push({ tex, tw: T, th, datos });
  }

  // Tapas: mansarda (tejas arriba), azotea (piso) y una agua (el techo inclinado).
  if (d.techoEstilo === 0) {
    const a = 0.35, b = 2 - a, datos: number[] = [];
    quad(datos, [V(a, h, b), V(b, h, b), V(b, h, a), V(a, h, a)], [[0, 1.3], [1.3, 1.3], [1.3, 0], [0, 0]], centro, 1.05);
    mallas.push({ tex: texturaTejas(d), tw: T, th: T, repetir: true, datos });
  } else if (d.techoEstilo === 2) {
    const datos: number[] = [];
    quad(datos, [V(0, p + 0.01, 2), V(2, p + 0.01, 2), V(2, p + 0.01, 0), V(0, p + 0.01, 0)], [[0, 2], [2, 2], [2, 0], [0, 0]], centro, 1);
    mallas.push({ tex: texturaAzotea(d), tw: T, th: T, repetir: true, datos });
  } else if (d.techoEstilo === 3) {
    const datos: number[] = [], largo = Math.hypot(2, rh);
    quad(datos, [V(0, p, 2), V(2, h, 2), V(2, h, 0), V(0, p, 0)], [[0, 2], [largo, 2], [largo, 0], [0, 0]], centro);
    mallas.push({ tex: texturaTejas(d), tw: T, th: T, repetir: true, datos });
  }

  // Chimenea (caja de ladrillo con humo), antena y bandera sobre el techo.
  if (d.chimenea) {
    const x0 = 1.42, x1 = 1.68, z0 = 1.22, z1 = 1.48, base = p, tope = Math.max(alturaTechoEn(d, x0, z0), alturaTechoEn(d, x1, z1)) + 0.32, datos: number[] = [];
    const lados: [P3, P3][] = [[V(x0, 0, z1), V(x1, 0, z1)], [V(x1, 0, z1), V(x1, 0, z0)], [V(x1, 0, z0), V(x0, 0, z0)], [V(x0, 0, z0), V(x0, 0, z1)]];
    const cc: P3 = [(x0 + x1) / 2, tope, (z0 + z1) / 2];
    for (const [a, b] of lados) quad(datos, [V(a[0], base, a[2]), V(b[0], base, b[2]), V(b[0], tope, b[2]), V(a[0], tope, a[2])], [[0, 1], [0.26, 1], [0.26, 1 - (tope - base) / 4], [0, 1 - (tope - base) / 4]], cc);
    quad(datos, [V(x0, tope, z1), V(x1, tope, z1), V(x1, tope, z0), V(x0, tope, z0)], [[0, 0.1], [0.26, 0.1], [0.26, 0], [0, 0]], cc, 0.5);
    mallas.push({ tex: texturaChimenea(), tw: T, th: T, repetir: true, datos });
    sprites.push({ tex: objetoTecho('humo'), x: 1.55, z: 1.35, y: tope, s: 0.45 });
  }
  if (d.antena) sprites.push({ tex: objetoTecho('antena'), x: 0.55, z: 0.5, y: alturaTechoEn(d, 0.55, 0.5) - 0.03, s: 0.5 });
  if (d.bandera) sprites.push({ tex: objetoTecho('bandera'), x: 1, z: 1.75, y: alturaTechoEn(d, 1, 1.75) - 0.03, s: 0.75 });

  // Jardín (mismas posiciones que en el World, relativas a la parcela).
  sprites.push({ tex: buzon(d), x: 0.35, z: 2.55, y: 0, s: 0.55 });
  for (const [k, c, f] of d.objetos) { const a = adorno(k), h = posHueco(c, f); if (a) sprites.push({ tex: a.tex, x: h.x, z: h.y, y: 0, s: a.escala }); }
  const ts = texturaSuelo(d.suelo);
  if (ts) { // suelo del jardín: el frente y el pasillo del costado
    const datos: number[] = [], y = 0.002;
    quad(datos, [V(0, y, 3), V(3, y, 3), V(3, y, 2), V(0, y, 2)], [[0, 1], [3, 1], [3, 0], [0, 0]], centro, 1);
    quad(datos, [V(2, y, 2), V(3, y, 2), V(3, y, 0), V(2, y, 0)], [[0, 2], [1, 2], [1, 0], [0, 0]], centro, 1);
    mallas.push({ tex: ts, tw: T, th: T, repetir: true, datos });
  }
  if (d.cerca) { // la cerca va fija (no gira con la cámara)
    const datos: number[] = [], ct = cerca(d);
    for (let x = 0; x < 2; x += 0.5) quad(datos, [V(x, 0, 2.95), V(x + 0.5, 0, 2.95), V(x + 0.5, 0.5, 2.95), V(x, 0.5, 2.95)], [[0, 1], [1, 1], [1, 0], [0, 0]], centro, 1);
    mallas.push({ tex: ct, tw: T, th: T, datos });
  }
  return { mallas, sprites, h };
}

// ── Suelo ──────────────────────────────────────────────────────────
function texturaPasto(): Tex {
  const t = new Uint32Array(T * T); let s = 7;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < t.length; i++) { const k = r(); t[i] = k < 0.08 ? 0xff52a83d : k < 0.5 ? 0xff3a7a2a : 0xff2f6b24; }
  return t;
}
function texturaCamino(): Tex {
  const t = new Uint32Array(T * T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const junta = x % 32 === 0 || (y + (x >= 32 ? 16 : 0)) % 32 === 0; t[y * T + x] = junta ? 0xff4a4a5a : ((x * 7 + y * 13) & 15) === 0 ? 0xffb6b0c4 : 0xff9a94a8; }
  return t;
}
function suelo(): Malla[] {
  const pasto: number[] = [], camino: number[] = [], c: P3 = [1, -1, 1];
  quad(pasto, [V(-6, 0, 8), V(8, 0, 8), V(8, 0, -6), V(-6, 0, -6)], [[0, 14], [14, 14], [14, 0], [0, 0]], c, 1);
  quad(camino, [V(0.55, 0.004, 3.4), V(0.95, 0.004, 3.4), V(0.95, 0.004, 2), V(0.55, 0.004, 2)], [[0, 1.4], [0.4, 1.4], [0.4, 0], [0, 0]], c, 1);
  return [{ tex: texturaPasto(), tw: T, th: T, repetir: true, datos: pasto }, { tex: texturaCamino(), tw: T, th: T, repetir: true, datos: camino }];
}

// ── Matrices ───────────────────────────────────────────────────────
function perspectiva(fov: number, asp: number, n: number, f: number) {
  const t = 1 / Math.tan(fov / 2), r = 1 / (n - f);
  return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + f) * r, -1, 0, 0, 2 * n * f * r, 0];
}
function mirar(ojo: number[], obj: number[]) {
  const z = ojo.map((v, i) => v - obj[i]); const lz = Math.hypot(...z); z.forEach((_, i) => (z[i] /= lz));
  const x = [z[2], 0, -z[0]]; const lx = Math.hypot(...x) || 1; x.forEach((_, i) => (x[i] /= lx));
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const pt = (a: number[]) => -(a[0] * ojo[0] + a[1] * ojo[1] + a[2] * ojo[2]);
  return { m: [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, pt(x), pt(y), pt(z), 1], derecha: x };
}
function mul(a: number[], b: number[]) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

const VS = `attribute vec3 p; attribute vec3 uvq; attribute float sh; uniform mat4 m; varying vec3 v; varying float s;
void main(){ gl_Position = m * vec4(p, 1.0); v = uvq; s = sh; }`;
const FS = `precision mediump float; uniform sampler2D tx; uniform float noche; varying vec3 v; varying float s;
void main(){
  vec4 c = texture2D(tx, v.xy / v.z);
  if (c.a < 0.5) discard;
  vec3 col = c.rgb * s;
  if (noche > 0.5) {
    bool foco = c.a < 0.998; // alfa 254 = pixel que brilla (ventanas encendidas, neón, foquitos; ver LUZ en casa.ts)
    col = foco ? c.rgb * 1.1 : c.rgb * s * vec3(0.36, 0.38, 0.6);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export type Vista = 'frente' | 'costado' | 'atras' | 'arriba';
const VISTAS: Record<Vista, { yaw: number; pitch: number }> = {
  frente: { yaw: 0.35, pitch: 0.22 }, costado: { yaw: Math.PI / 2, pitch: 0.2 }, atras: { yaw: Math.PI - 0.35, pitch: 0.25 }, arriba: { yaw: 0.6, pitch: 1.35 },
};

/** Visor 3D: arrastra para girar, rueda o dos dedos para acercar. */
export function Casa3D({ diseno, usuario, avatar }: { diseno: DisenoCasa; usuario: string; avatar: string | null }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [sinWebGL, setSinWebGL] = useState(false);
  const [girar, setGirar] = useState(true);
  const [noche, setNoche] = useState(false);
  const [pixel, setPixel] = useState(true);
  const cam = useRef({ yaw: 0.5, pitch: 0.28, dist: 6.2, alto: 0, destino: null as null | { yaw: number; pitch: number } });
  const gl = useRef<{ g: WebGLRenderingContext; prog: WebGLProgram; buf: WebGLBuffer; tex: Map<Tex, WebGLTexture>; escena: Escena | null; suelo: Malla[] } | null>(null);
  const estado = useRef({ girar: true, noche: false, pixel: true, sucio: true });
  estado.current.girar = girar; estado.current.noche = noche; estado.current.pixel = pixel;

  // Contexto, programa y suelo (una vez).
  useEffect(() => {
    const cv = lienzo.current!;
    const g = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!g) { setSinWebGL(true); return; }
    const sh = (tipo: number, src: string) => { const s = g.createShader(tipo)!; g.shaderSource(s, src); g.compileShader(s); return s; };
    const prog = g.createProgram()!;
    g.attachShader(prog, sh(g.VERTEX_SHADER, VS)); g.attachShader(prog, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) { setSinWebGL(true); return; }
    g.useProgram(prog); g.enable(g.DEPTH_TEST);
    gl.current = { g, prog, buf: g.createBuffer()!, tex: new Map(), escena: null, suelo: suelo() };
    return () => { const x = gl.current; if (!x) return; for (const t of x.tex.values()) x.g.deleteTexture(t); x.g.deleteBuffer(x.buf); x.g.deleteProgram(prog); gl.current = null; };
  }, []);

  // Escena: se reconstruye cuando cambia el diseño.
  useEffect(() => {
    const x = gl.current; if (!x) return;
    for (const t of x.tex.values()) x.g.deleteTexture(t);
    x.tex.clear();
    x.escena = construir(diseno, usuario, avatar);
    // Si cambió la altura (pisos o techo), se aleja o acerca para que quepa entera.
    const c = cam.current;
    if (Math.abs(c.alto - x.escena.h) > 0.01) { c.dist = Math.min(11, 3.6 + 1.25 * x.escena.h); c.alto = x.escena.h; }
    estado.current.sucio = true;
  }, [diseno, usuario, avatar, sinWebGL]);

  const textura = useCallback((tex: Tex, tw: number, th: number, repetir = false) => {
    const x = gl.current!, g = x.g;
    let t = x.tex.get(tex);
    if (!t) {
      t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, tw, th, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength));
      const w = repetir && (th & (th - 1)) === 0 ? g.REPEAT : g.CLAMP_TO_EDGE;
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w);
      x.tex.set(tex, t);
    }
    return t;
  }, []);

  // Dibujo continuo (solo redibuja si algo cambió o está girando).
  useEffect(() => {
    if (sinWebGL) return;
    const cv = lienzo.current!;
    let raf = 0, antes = performance.now();
    const cuadro = (ahora: number) => {
      raf = requestAnimationFrame(cuadro);
      const x = gl.current, e = estado.current, c = cam.current;
      if (!x?.escena) return;
      const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
      if (c.destino) {
        let dy = c.destino.yaw - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        c.yaw += dy * 0.15; c.pitch += (c.destino.pitch - c.pitch) * 0.15; e.sucio = true;
        if (Math.abs(dy) < 0.002 && Math.abs(c.destino.pitch - c.pitch) < 0.002) c.destino = null;
      } else if (e.girar) { c.yaw += dt * 0.35; e.sucio = true; }
      // Resolución: modo pixel (como el World) o nítida.
      const esc = e.pixel ? Math.min(1, Math.max(1 / 3, 240 / Math.max(1, cv.clientWidth))) : Math.min(2, window.devicePixelRatio || 1); // pixel: ~1/3, pero nunca menos de 240 px de ancho
      const W = Math.max(1, Math.round(cv.clientWidth * esc)), H = Math.max(1, Math.round(cv.clientHeight * esc));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; e.sucio = true; }
      if (!e.sucio) return;
      e.sucio = false;
      const g = x.g, { escena } = x;
      g.viewport(0, 0, W, H);
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      const obj = [1, escena.h * 0.45, 1.25];
      const ojo = [obj[0] + c.dist * Math.sin(c.yaw) * Math.cos(c.pitch), obj[1] + c.dist * Math.sin(c.pitch), obj[2] + c.dist * Math.cos(c.yaw) * Math.cos(c.pitch)];
      const vista = mirar(ojo, obj);
      g.uniformMatrix4fv(g.getUniformLocation(x.prog, 'm'), false, new Float32Array(mul(perspectiva(0.75, W / H, 0.1, 60), vista.m)));
      g.uniform1f(g.getUniformLocation(x.prog, 'noche'), e.noche ? 1 : 0);
      const ap = g.getAttribLocation(x.prog, 'p'), au = g.getAttribLocation(x.prog, 'uvq'), as = g.getAttribLocation(x.prog, 'sh');
      g.bindBuffer(g.ARRAY_BUFFER, x.buf);
      g.enableVertexAttribArray(ap); g.enableVertexAttribArray(au); g.enableVertexAttribArray(as);
      const dibuja = (m: Malla) => {
        g.bindTexture(g.TEXTURE_2D, textura(m.tex, m.tw, m.th, m.repetir));
        g.bufferData(g.ARRAY_BUFFER, new Float32Array(m.datos), g.DYNAMIC_DRAW);
        g.vertexAttribPointer(ap, 3, g.FLOAT, false, 28, 0); g.vertexAttribPointer(au, 3, g.FLOAT, false, 28, 12); g.vertexAttribPointer(as, 1, g.FLOAT, false, 28, 24);
        g.drawArrays(g.TRIANGLES, 0, m.datos.length / 7);
      };
      for (const m of x.suelo) dibuja(m);
      for (const m of escena.mallas) dibuja(m);
      // Sprites que miran a la cámara (solo giran sobre el eje vertical, como en el World).
      const [rx, , rz] = vista.derecha;
      for (const s of escena.sprites) {
        const datos: number[] = [], m = s.s / 2;
        quad(datos, [V(s.x - rx * m, s.y, s.z - rz * m), V(s.x + rx * m, s.y, s.z + rz * m), V(s.x + rx * m, s.y + s.s, s.z + rz * m), V(s.x - rx * m, s.y + s.s, s.z - rz * m)],
          [[0, 1], [1, 1], [1, 0], [0, 0]], [0, 0, 0], 1);
        dibuja({ tex: s.tex, tw: T, th: T, datos });
      }
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, [sinWebGL, textura]);
  useEffect(() => { estado.current.sucio = true; }, [noche, pixel]);

  // Controles: arrastrar gira, rueda / pellizco acerca, flechas y +/− con el teclado.
  useEffect(() => {
    const cv = lienzo.current!, c = cam.current, e = estado.current;
    const punteros = new Map<number, { x: number; y: number }>();
    let pellizco = 0;
    const tocar = () => { c.destino = null; setGirar(false); e.sucio = true; };
    const acercar = (f: number) => { c.dist = Math.min(11, Math.max(2.4, c.dist * f)); e.sucio = true; };
    const down = (ev: PointerEvent) => { cv.setPointerCapture(ev.pointerId); punteros.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); tocar(); };
    const move = (ev: PointerEvent) => {
      const prev = punteros.get(ev.pointerId); if (!prev) return;
      punteros.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (punteros.size === 2) {
        const [a, b] = [...punteros.values()], dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (pellizco) acercar(pellizco / dd); pellizco = dd; return;
      }
      c.yaw -= (ev.clientX - prev.x) * 0.01;
      c.pitch = Math.min(1.45, Math.max(0.04, c.pitch + (ev.clientY - prev.y) * 0.008));
      e.sucio = true;
    };
    const up = (ev: PointerEvent) => { punteros.delete(ev.pointerId); if (punteros.size < 2) pellizco = 0; };
    const wheel = (ev: WheelEvent) => { ev.preventDefault(); tocar(); acercar(Math.exp(ev.deltaY * 0.0012)); };
    const key = (ev: KeyboardEvent) => {
      const m: Record<string, () => void> = {
        ArrowLeft: () => { c.yaw += 0.15; }, ArrowRight: () => { c.yaw -= 0.15; },
        ArrowUp: () => { c.pitch = Math.min(1.45, c.pitch + 0.1); }, ArrowDown: () => { c.pitch = Math.max(0.04, c.pitch - 0.1); },
        '+': () => acercar(0.88), '=': () => acercar(0.88), '-': () => acercar(1.14),
      };
      if (!m[ev.key]) return;
      ev.preventDefault(); tocar(); m[ev.key](); e.sucio = true;
    };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('keydown', key);
    return () => {
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
      cv.removeEventListener('wheel', wheel); cv.removeEventListener('keydown', key);
    };
  }, []);

  const ir = (v: Vista) => { cam.current.destino = VISTAS[v]; setGirar(false); };

  return (
    <div className={`casa3d${noche ? ' casa3d--noche' : ''}`}>
      <canvas ref={lienzo} className={`casa3d-lienzo${pixel ? ' casa3d-lienzo--pixel' : ''}`} tabIndex={0}
        aria-label="Vista 3D de tu casita. Arrastra para girarla, usa la rueda o dos dedos para acercar; con el teclado, flechas y + o −." />
      {sinWebGL && <p className="casa3d-aviso mono">Tu navegador no puede mostrar la vista 3D. Tus cambios se guardan igual.</p>}
      <div className="casa3d-barra" role="toolbar" aria-label="Vista">
        {(['frente', 'costado', 'atras', 'arriba'] as Vista[]).map((v) => (
          <button key={v} type="button" onClick={() => ir(v)}>{{ frente: 'Frente', costado: 'Costado', atras: 'Atrás', arriba: 'Arriba' }[v]}</button>
        ))}
        <span className="casa3d-sep" />
        <button type="button" aria-pressed={girar} onClick={() => setGirar((x) => !x)}>Girar</button>
        <button type="button" aria-pressed={noche} onClick={() => setNoche((x) => !x)}>Noche</button>
        <button type="button" aria-pressed={pixel} onClick={() => setPixel((x) => !x)}>Pixel</button>
      </div>
      <p className="casa3d-ayuda mono">arrastra para girar · rueda o dos dedos para acercar</p>
    </div>
  );
}
