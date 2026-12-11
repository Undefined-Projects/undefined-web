'use client';
import { useEffect, useRef, useState } from 'react';
import { PALETA, TAM, VACIO, aleatorio } from '@/lib/avatar';

type Herramienta = 'lapiz' | 'borrador' | 'cubeta';
const NOMBRES = ['Transparente', 'Tinta', 'Blanco', 'Gris', 'Rosa', 'Rosa claro', 'Violeta', 'Azul', 'Índigo', 'Amarillo', 'Naranja', 'Rojo', 'Turquesa', 'Verde', 'Piel clara', 'Piel oscura'];

/**
 * Lienzo 16×16 para el mural de la casita (mismo formato y paleta que los avatares).
 * `onTrazo` avisa al empezar cada trazo, para que el editor guarde un paso de "Deshacer" por trazo y no por pixel.
 */
export function MuralLienzo({ valor, onCambio, onTrazo, avatar }: { valor: string; onCambio: (v: string) => void; onTrazo: () => void; avatar: string | null }) {
  const [color, setColor] = useState(4);
  const [herr, setHerr] = useState<Herramienta>('lapiz');
  const [espejo, setEspejo] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pintando = useRef(false);
  const actual = useRef(valor);
  actual.current = valor;

  useEffect(() => {
    const cv = lienzo.current; if (!cv) return;
    const S = cv.width / TAM, g = cv.getContext('2d')!;
    for (let i = 0; i < TAM * TAM; i++) {
      const x = i % TAM, y = (i / TAM) | 0, c = PALETA[parseInt(valor[i], 16)];
      g.fillStyle = c ?? ((x + y) % 2 ? '#1A0E20' : '#120A16'); g.fillRect(x * S, y * S, S, S);
    }
    g.strokeStyle = 'rgba(250,57,186,0.12)'; g.lineWidth = 1;
    for (let k = 1; k < TAM; k++) { g.beginPath(); g.moveTo(k * S + 0.5, 0); g.lineTo(k * S + 0.5, cv.height); g.moveTo(0, k * S + 0.5); g.lineTo(cv.width, k * S + 0.5); g.stroke(); }
  }, [valor]);

  const celda = (e: React.PointerEvent) => {
    const r = lienzo.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * TAM), y = Math.floor(((e.clientY - r.top) / r.height) * TAM);
    return x >= 0 && y >= 0 && x < TAM && y < TAM ? { x, y } : null;
  };
  const pintar = (x: number, y: number) => {
    const v = (herr === 'borrador' ? 0 : color).toString(16), arr = actual.current.split('');
    if (herr === 'cubeta') {
      const obj = arr[y * TAM + x]; if (obj === v) return;
      const pila = [[x, y]];
      while (pila.length) {
        const [cx, cy] = pila.pop()!;
        if (cx < 0 || cy < 0 || cx >= TAM || cy >= TAM || arr[cy * TAM + cx] !== obj) continue;
        arr[cy * TAM + cx] = v; pila.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
    } else { arr[y * TAM + x] = v; if (espejo) arr[y * TAM + (TAM - 1 - x)] = v; }
    const nuevo = arr.join('');
    if (nuevo === actual.current) return;
    actual.current = nuevo; onCambio(nuevo);
  };
  const reemplazar = (v: string) => { onTrazo(); onCambio(v); };

  return (
    <div className="mural">
      <canvas ref={lienzo} width={320} height={320} className="mural-lienzo" aria-label="Lienzo del mural, 16 por 16 pixeles"
        onPointerDown={(e) => { const c = celda(e); if (!c) return; e.currentTarget.setPointerCapture(e.pointerId); onTrazo(); pintando.current = herr !== 'cubeta'; pintar(c.x, c.y); }}
        onPointerMove={(e) => { if (!pintando.current) return; const c = celda(e); if (c) pintar(c.x, c.y); }}
        onPointerUp={() => { pintando.current = false; }} onPointerCancel={() => { pintando.current = false; }} />
      <div className="mural-controles">
        <div className="avatar-paleta" role="radiogroup" aria-label="Color">
          {PALETA.map((c, i) => i === 0 ? null : (
            <button key={i} type="button" role="radio" aria-checked={color === i && herr !== 'borrador'} aria-label={NOMBRES[i]} title={NOMBRES[i]}
              className={`avatar-color${color === i && herr !== 'borrador' ? ' is-on' : ''}`} style={{ background: c! }}
              onClick={() => { setColor(i); if (herr === 'borrador') setHerr('lapiz'); }} />
          ))}
        </div>
        <div className="casa-opciones">
          {([['lapiz', 'Lápiz'], ['borrador', 'Borrador'], ['cubeta', 'Cubeta']] as const).map(([h, l]) => (
            <button key={h} type="button" className="casa-opcion" aria-pressed={herr === h} onClick={() => setHerr(h)}>{l}</button>
          ))}
          <button type="button" className="casa-opcion" aria-pressed={espejo} onClick={() => setEspejo((v) => !v)}>Espejo</button>
        </div>
        <div className="casa-opciones">
          {avatar && <button type="button" className="casa-opcion" onClick={() => reemplazar(avatar)}>Copiar mi avatar</button>}
          <button type="button" className="casa-opcion" onClick={() => reemplazar(aleatorio())}>Al azar</button>
          <button type="button" className="casa-opcion" onClick={() => reemplazar(VACIO)}>Limpiar</button>
        </div>
      </div>
    </div>
  );
}
