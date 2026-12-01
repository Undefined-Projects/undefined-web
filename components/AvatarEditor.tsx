'use client';

/**
 * Editor de avatar 16×16: lápiz, borrador, cubeta, espejo, deshacer y aleatorio.
 * El círculo punteado marca lo que se ve dentro de la bolita del mundo.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionForm } from './ActionForm';
import { PixelAvatar } from './PixelAvatar';
import { guardarAvatar } from '@/lib/actions/cuenta';
import { PALETA, TAM, VACIO, aleatorio, esAvatar } from '@/lib/avatar';

type Herramienta = 'lapiz' | 'borrador' | 'cubeta';
const NOMBRES = ['Transparente', 'Tinta', 'Blanco', 'Gris', 'Rosa', 'Rosa claro', 'Violeta', 'Azul', 'Índigo', 'Amarillo', 'Naranja', 'Rojo', 'Turquesa', 'Verde', 'Piel clara', 'Piel oscura'];

export function AvatarEditor({ inicial, usuario }: { inicial: string | null; usuario: string }) {
  const [px, setPx] = useState<string>(esAvatar(inicial) ? inicial : VACIO);
  const [color, setColor] = useState(4);
  const [herr, setHerr] = useState<Herramienta>('lapiz');
  const [espejo, setEspejo] = useState(false);
  const [historial, setHistorial] = useState<string[]>([]);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pintando = useRef(false);
  const actual = useRef(px);
  actual.current = px;

  const dibujar = useCallback(() => {
    const cv = lienzo.current;
    if (!cv) return;
    const S = cv.width / TAM;
    const ctx = cv.getContext('2d')!;
    for (let i = 0; i < TAM * TAM; i++) {
      const x = i % TAM, y = Math.floor(i / TAM);
      const c = PALETA[parseInt(px[i], 16)];
      ctx.fillStyle = c ?? ((x + y) % 2 ? '#1A0E20' : '#120A16'); // cuadros = transparente
      ctx.fillRect(x * S, y * S, S, S);
    }
    ctx.strokeStyle = 'rgba(250,57,186,0.12)'; ctx.lineWidth = 1;
    for (let k = 1; k < TAM; k++) {
      ctx.beginPath(); ctx.moveTo(k * S + 0.5, 0); ctx.lineTo(k * S + 0.5, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, k * S + 0.5); ctx.lineTo(cv.width, k * S + 0.5); ctx.stroke();
    }
    ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(79,134,238,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cv.width / 2, cv.height / 2, cv.width / 2 - 1, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }, [px]);
  useEffect(dibujar, [dibujar]);

  const celda = (e: React.PointerEvent) => {
    const r = lienzo.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * TAM), y = Math.floor(((e.clientY - r.top) / r.height) * TAM);
    return x >= 0 && y >= 0 && x < TAM && y < TAM ? { x, y } : null;
  };

  const pintar = (x: number, y: number) => {
    const v = (herr === 'borrador' ? 0 : color).toString(16);
    const arr = actual.current.split('');
    if (herr === 'cubeta') {
      const objetivo = arr[y * TAM + x];
      if (objetivo === v) return;
      const pila = [[x, y]];
      while (pila.length) {
        const [cx, cy] = pila.pop()!;
        if (cx < 0 || cy < 0 || cx >= TAM || cy >= TAM || arr[cy * TAM + cx] !== objetivo) continue;
        arr[cy * TAM + cx] = v;
        pila.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
    } else {
      arr[y * TAM + x] = v;
      if (espejo) arr[y * TAM + (TAM - 1 - x)] = v;
    }
    const nuevo = arr.join('');
    actual.current = nuevo;
    setPx(nuevo);
  };

  const guardarPaso = () => setHistorial((h) => [...h.slice(-49), actual.current]);
  const deshacer = () => setHistorial((h) => { if (!h.length) return h; setPx(h[h.length - 1]); return h.slice(0, -1); });
  const reemplazar = (v: string) => { guardarPaso(); setPx(v); };

  // Ctrl/Cmd+Z para deshacer.
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshacer(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return (
    <ActionForm id="avatar" action={guardarAvatar} submit="Guardar avatar" className="card card--light form avatar-editor">
      <div className="form-head">
        <h2 className="form-title">Tu avatar</h2>
        <span className="chip-privado chip-publico">16 × 16 px</span>
      </div>
      <input type="hidden" name="avatar" value={px} />

      <div className="avatar-zona">
        <canvas
          ref={lienzo}
          width={384}
          height={384}
          className="avatar-lienzo"
          aria-label="Lienzo de 16 por 16 pixeles"
          onPointerDown={(e) => {
            const c = celda(e); if (!c) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            guardarPaso(); pintando.current = herr !== 'cubeta'; pintar(c.x, c.y);
          }}
          onPointerMove={(e) => { if (!pintando.current) return; const c = celda(e); if (c) pintar(c.x, c.y); }}
          onPointerUp={() => { pintando.current = false; }}
          onPointerCancel={() => { pintando.current = false; }}
        />
        <div className="avatar-vistas" aria-label="Vista previa">
          <PixelAvatar avatar={px} usuario={usuario} size={96} />
          <PixelAvatar avatar={px} usuario={usuario} size={40} />
          <PixelAvatar avatar={px} usuario={usuario} size={16} round={false} className="avatar-real" />
          <span className="mono muted-dark">@{usuario}</span>
        </div>
      </div>

      <div className="avatar-paleta" role="radiogroup" aria-label="Color">
        {PALETA.map((c, i) => i === 0 ? null : (
          <button key={i} type="button" role="radio" aria-checked={color === i && herr !== 'borrador'} aria-label={NOMBRES[i]} title={NOMBRES[i]}
            className={`avatar-color${color === i && herr !== 'borrador' ? ' is-on' : ''}`} style={{ background: c! }}
            onClick={() => { setColor(i); if (herr === 'borrador') setHerr('lapiz'); }} />
        ))}
      </div>

      <div className="avatar-herramientas">
        {([['lapiz', 'Lápiz'], ['borrador', 'Borrador'], ['cubeta', 'Cubeta']] as const).map(([h, l]) => (
          <button key={h} type="button" className={`avatar-btn${herr === h ? ' is-on' : ''}`} aria-pressed={herr === h} onClick={() => setHerr(h)}>{l}</button>
        ))}
        <button type="button" className={`avatar-btn${espejo ? ' is-on' : ''}`} aria-pressed={espejo} onClick={() => setEspejo((v) => !v)}>Espejo</button>
        <button type="button" className="avatar-btn" onClick={deshacer} disabled={!historial.length}>Deshacer</button>
        <button type="button" className="avatar-btn" onClick={() => reemplazar(aleatorio())}>Aleatorio</button>
        <button type="button" className="avatar-btn" onClick={() => reemplazar(VACIO)}>Limpiar</button>
      </div>
      <p className="mono muted-dark avatar-nota">Lo que quede fuera del círculo no se ve en la bolita del mundo. Guarda en blanco para quitar tu avatar.</p>
    </ActionForm>
  );
}
