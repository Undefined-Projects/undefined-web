/**
 * Isla del HackMeThon: las piezas que se dibujan en el navegador (pixel art con canvas 2D) porque llevan texto,
 * los logos reales de los equipos o una imagen: consolas de las fases, podio, menciones, el Chihuacornio dorado,
 * la carrera de caballos, la mesa de los tres puestos, las luces del Arduino, el cartel, la encuesta, el break,
 * el arco de entrada y el muro con los 39 equipos.
 *
 * Cada dibujo devuelve una textura { tex, tw, th } con alfa recortado (0 o 255) para el motor de sprites.
 */
import { LOGO_PALETA } from '@/components/LogoEquipo';

export type Dibujo = { tex: Uint32Array; tw: number; th: number };
/** Dónde va el póster dentro de la textura del caballete (fracciones de ancho y alto). */
export const CARTEL_MARCO = { x0: 8 / 256, x1: 248 / 256, y0: 8 / 248, y1: 168 / 248 };
export type EquipoHM = { nombre: string; logo: string | null };

const C = {
  phos: '#fa39ba', hi: '#ffd3ee', dim: '#b0559b', osc: '#5a1a4c', screen: '#0a070c', screen3: '#1a0e20',
  azul: '#4f86ee', azulOsc: '#21498e', verde: '#3ddc97', ambar: '#ffcf6e', ambarOsc: '#b07a2a',
  piedra: '#3a3248', piedraOsc: '#221c2e', piedraClara: '#5a4f6a', madera: '#4a2c2a', maderaOsc: '#2a1717', maderaClara: '#6b4038',
  oro: '#ffd166', oroOsc: '#b8860b', oroHi: '#fff3b0', uv: '#d946ef',
};

function lienzo(tw: number, th: number, pintar: (g: CanvasRenderingContext2D) => void): Dibujo {
  const cv = document.createElement('canvas');
  cv.width = tw; cv.height = th;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  pintar(g);
  const d = g.getImageData(0, 0, tw, th).data;
  const tex = new Uint32Array(tw * th);
  for (let i = 0; i < tw * th; i++) {
    const a = d[i * 4 + 3];
    tex[i] = a < 110 ? 0 : (0xff000000 | (d[i * 4 + 2] << 16) | (d[i * 4 + 1] << 8) | d[i * 4]) >>> 0;
  }
  return { tex, tw, th };
}
const r = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const marco = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => { r(g, x, y, w, 1, c); r(g, x, y + h - 1, w, 1, c); r(g, x, y, 1, h, c); r(g, x + w - 1, y, 1, h, c); };
function texto(g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, c: string, fuente: string, alinear: CanvasTextAlign = 'center') {
  g.font = `${px}px ${fuente}`; g.textAlign = alinear; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y);
}
/** Logo de 16×16 de un equipo (formato de equipos.logo: 256 caracteres 0–7), a escala `e`. */
function logo(g: CanvasRenderingContext2D, l: string | null | undefined, x: number, y: number, e = 1) {
  if (!l || l.length !== 256) { r(g, x, y, 16 * e, 16 * e, C.screen3); marco(g, x, y, 16 * e, 16 * e, C.osc); return; }
  for (let i = 0; i < 256; i++) { const c = LOGO_PALETA[Number(l[i])]; if (c) r(g, x + (i % 16) * e, y + Math.floor(i / 16) * e, e, e, c); }
}
const piedraBase = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  r(g, x, y, w, h, C.piedra); r(g, x - 1, y, w + 2, 2, C.piedraClara); r(g, x, y + h - 2, w, 2, C.piedraOsc);
};

export function crearIslaHM(equipos: EquipoHM[], fPixel: string, fMono: string, cartel: HTMLImageElement | null) {
  const de = (n: string) => equipos.find((e) => e.nombre.toLowerCase() === n.toLowerCase())?.logo ?? null;
  const d: Record<string, Dibujo | Dibujo[]> = {};

  // ── Consolas de las 7 fases: una terminal de pie con el número de la fase en la pantalla.
  const partes = ['P.IZQ', 'P.DER', 'B.IZQ', 'B.DER', 'TORSO', 'CABEZA', 'CORAZÓN'];
  for (let n = 1; n <= 7; n++) {
    d[`consola-${n}`] = lienzo(36, 60, (g) => {
      r(g, 14, 30, 8, 24, C.piedraOsc); r(g, 15, 30, 1, 24, C.dim);               // pie
      piedraBase(g, 6, 54, 24, 6);
      r(g, 2, 4, 32, 28, C.piedraOsc); marco(g, 2, 4, 32, 28, C.phos);           // cabeza de la terminal
      r(g, 5, 7, 26, 18, n === 7 ? '#2a0a1e' : C.screen3);                        // pantalla
      texto(g, String(n), 18, 15, 16, n === 7 ? C.phos : C.hi, fPixel);
      texto(g, partes[n - 1], 18, 28, 5, C.verde, fMono);
    });
  }

  // ── Podio con los logos de los tres primeros lugares.
  d.podio = lienzo(78, 62, (g) => {
    const esc: [number, number, string, string][] = [[0, 22, '2', 'Lostilines'], [26, 30, '1', 'PHYTONES'], [52, 14, '3', 'La Orden del Fénix']];
    for (const [x, h, n, eq] of esc) {
      const y = 62 - h;
      r(g, x, y, 26, h, C.piedra); r(g, x, y, 26, 2, C.piedraClara); r(g, x + 25, y, 1, h, C.piedraOsc);
      texto(g, n, x + 13, y + Math.min(h / 2 + 1, 12), 10, n === '1' ? C.oro : n === '2' ? '#d9dde8' : '#e7a56b', fPixel);
      logo(g, de(eq), x + 5, y - 17);
    }
  });

  // ── Menciones honoríficas: un poste con placa y el logo del equipo.
  for (const eq of ['KASAMA', 'Iced Teas']) d[`mencion-${eq}`] = lienzo(24, 50, (g) => {
    r(g, 10, 22, 4, 24, C.piedraOsc); piedraBase(g, 3, 46, 18, 4);
    r(g, 1, 1, 22, 22, C.screen3); marco(g, 1, 1, 22, 22, C.azul);
    logo(g, de(eq), 4, 4);
    r(g, 8, 22, 8, 3, C.azul); // listón
  });

  // ── El Chihuacornio dorado: un unicornio de oro sobre pedestal (premio de BYPASS y del concurso de Instagram).
  // # cuerpo · m crin · c cuerno · o ojo
  const unicornio = [
    '.....................c..',
    '....................c...',
    '...................c....',
    '..............m#.##.....',
    '.............m#######...',
    '............mm#o######..',
    '...........mm##....###..',
    '..........mm##..........',
    '.........mm###..........',
    '........mm####..........',
    'mm.....#######..........',
    '.mm###########..........',
    '..############..........',
    '..############..........',
    '..##.##...##.##.........',
    '..##.##...##.##.........',
    '..##.##...##.##.........',
    '..#..#.....#..#.........',
  ];
  d.chihuacornio = lienzo(52, 64, (g) => {
    const e = 2, ox = 2, oy = 6;
    unicornio.forEach((fila, j) => [...fila].forEach((ch, i) => {
      if (ch === '.') return;
      const borde = ch === '#' && ((unicornio[j - 1]?.[i] ?? '.') === '.');
      const c = ch === 'c' ? C.oroHi : ch === 'm' ? C.oroOsc : ch === 'o' ? C.screen : borde ? C.oroHi : j > 13 ? C.oroOsc : C.oro;
      r(g, ox + i * e, oy + j * e, e, e, c);
    }));
    piedraBase(g, 6, 44, 34, 20);
    r(g, 11, 50, 24, 9, '#2a1a12'); marco(g, 11, 50, 24, 9, C.ambar);
    texto(g, 'BYPASS', 23, 55, 5, C.ambar, fMono);
  });

  // ── La carrera: la pantalla del proyector con caballos de feria; se anima en 4 cuadros.
  const colores = [C.phos, C.azul, C.verde, C.ambar, C.hi];
  d.carrera = [0, 1, 2, 3].map((f) => lienzo(70, 54, (g) => {
    r(g, 8, 40, 3, 14, C.piedraOsc); r(g, 59, 40, 3, 14, C.piedraOsc);           // patas
    r(g, 0, 0, 70, 42, C.screen); marco(g, 0, 0, 70, 42, C.phos);
    texto(g, 'LA CARRERA', 35, 5, 6, C.hi, fMono);
    for (let i = 0; i < 5; i++) {
      const y = 11 + i * 6;
      r(g, 3, y + 4, 64, 1, C.osc);                                               // carril
      const x = 4 + ((i * 11 + f * (3 + i)) % 50);
      const c = colores[i];
      r(g, x, y + 1, 6, 2, c); r(g, x + 5, y, 2, 2, c); r(g, x + 1, y + 3, 1, 1, c); r(g, x + 4, y + 3, 1, 1, c); // caballito
    }
    r(g, 64, 9, 1, 31, C.hi);                                                     // meta
  }));

  // ── Los tres puestos: una mesa con Terminal, Pantalla y Datos.
  d.mesa = lienzo(66, 40, (g) => {
    r(g, 2, 22, 62, 4, C.maderaClara); r(g, 2, 26, 62, 2, C.madera); r(g, 5, 28, 3, 12, C.maderaOsc); r(g, 58, 28, 3, 12, C.maderaOsc);
    const p: [number, string, string][] = [[4, 'T', C.verde], [24, 'P', C.azul], [44, 'D', C.ambar]];
    for (const [x, l, c] of p) {
      r(g, x, 4, 18, 14, C.piedraOsc); marco(g, x, 4, 18, 14, c); r(g, x + 8, 18, 2, 4, C.piedraOsc);
      texto(g, l, x + 9, 11, 8, c, fPixel);
    }
  });

  // ── Luces del Arduino: postes cuya lámpara cambia de color (4 cuadros).
  d.luz = [C.phos, C.azul, C.verde, C.uv].map((c) => lienzo(14, 60, (g) => {
    r(g, 6, 14, 2, 42, C.piedraOsc); piedraBase(g, 3, 56, 8, 4);
    r(g, 2, 2, 10, 12, C.screen3); marco(g, 2, 2, 10, 12, C.piedraClara);
    r(g, 4, 4, 6, 8, c); r(g, 5, 5, 2, 3, '#ffffff');
    r(g, 3, 0, 8, 2, C.piedraClara);
  }));

  // ── El cartel del evento en un caballete.
  // (a 4×: 256×248; el póster ocupa CARTEL_MARCO dentro de la textura y, de cerca, se repinta nítido en la capa de texto)
  d.cartel = lienzo(256, 248, (g) => {
    r(g, 40, 176, 12, 72, C.madera); r(g, 204, 176, 12, 72, C.madera); r(g, 120, 176, 12, 56, C.maderaOsc);
    r(g, 0, 0, 256, 176, C.maderaOsc); marco(g, 0, 0, 256, 176, C.maderaClara);
    g.imageSmoothingEnabled = true;
    if (cartel) g.drawImage(cartel, 8, 8, 240, 160); else r(g, 8, 8, 240, 160, C.screen3);
  });

  // ── La encuesta: un buzón con la calificación.
  d.encuesta = lienzo(30, 52, (g) => {
    r(g, 13, 26, 4, 22, C.piedraOsc); piedraBase(g, 6, 48, 18, 4);
    r(g, 1, 2, 28, 24, C.azulOsc); marco(g, 1, 2, 28, 24, C.azul); r(g, 6, 6, 18, 2, C.screen);
    texto(g, '4.76', 15, 15, 7, C.hi, fPixel);
    texto(g, '★★★★★', 15, 22, 5, C.ambar, fMono);
  });

  // ── El break: pizza y sushi.
  d.break = lienzo(54, 34, (g) => {
    r(g, 2, 16, 50, 4, C.maderaClara); r(g, 2, 20, 50, 2, C.madera); r(g, 5, 22, 3, 12, C.maderaOsc); r(g, 46, 22, 3, 12, C.maderaOsc);
    g.fillStyle = '#e09b3d'; g.beginPath(); g.arc(15, 12, 10, Math.PI, 0); g.fill();                 // pizza
    g.fillStyle = '#f3d27a'; g.beginPath(); g.arc(15, 13, 8, Math.PI, 0); g.fill();
    for (const [x, y] of [[11, 9], [17, 7], [19, 11], [13, 12]]) r(g, x, y, 2, 2, '#c0392b');
    for (let i = 0; i < 3; i++) { const x = 30 + i * 7; r(g, x, 9, 6, 6, '#1d2b1f'); r(g, x + 1, 10, 4, 4, '#f4efe6'); r(g, x + 2, 11, 2, 2, '#f08a5d'); } // sushi
  });

  // ── El arco de entrada (letrero que cuelga entre los dos postes).
  const pintarArco = (g: CanvasRenderingContext2D, e: number) => {
    g.save(); g.scale(e, e);
    r(g, 0, 0, 110, 26, C.screen); marco(g, 0, 0, 110, 26, C.phos); marco(g, 2, 2, 106, 22, C.osc);
    texto(g, 'HACKMETHON 2.0', 55, 10, 9, C.hi, fPixel);
    texto(g, 'THE ANATOMY OF A MACHINE', 55, 19, 5, C.phos, fMono);
    g.restore();
  };
  d.arco = lienzo(110, 26, (g) => pintarArco(g, 1));
  // Versión en alta (8×) para repintarla nítida en la capa de texto.
  const arcoHD = document.createElement('canvas'); arcoHD.width = 880; arcoHD.height = 208;
  pintarArco(arcoHD.getContext('2d')!, 8);

  // ── Muro de los equipos: 6 logos por celda (3 × 2), en el orden alfabético de la base.
  const muro: Dibujo[] = [];
  for (let c = 0; c < Math.ceil(Math.max(1, equipos.length) / 6); c++) {
    muro.push(lienzo(64, 64, (g) => {
      r(g, 0, 0, 64, 64, C.piedraOsc);
      r(g, 0, 0, 64, 3, C.phos); r(g, 0, 61, 64, 3, C.osc);
      for (let i = 0; i < 6; i++) {
        const eq = equipos[c * 6 + i];
        const x = 4 + (i % 3) * 20, y = 10 + Math.floor(i / 3) * 26;
        r(g, x - 1, y - 1, 18, 18, C.screen); marco(g, x - 1, y - 1, 18, 18, C.dim);
        if (eq) logo(g, eq.logo, x, y);
      }
    }));
  }
  /** Piezas que, de cerca, se repintan nítidas en la capa de texto: imagen y qué parte de su textura ocupan. */
  const nitidas: Record<string, { img: CanvasImageSource; marco: { x0: number; x1: number; y0: number; y1: number } }> = {
    arco: { img: arcoHD, marco: { x0: 0, x1: 1, y0: 0, y1: 1 } },
    ...(cartel ? { cartel: { img: cartel, marco: CARTEL_MARCO } } : {}),
  };
  return { dibujos: d, muro, nitidas };
}

