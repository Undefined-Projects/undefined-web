'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  COLORES_CASA, JARDINES, MATERIALES, PISOS, TECHOS, VENTANAS, buzon, jardin, texturasCasa, type Cara, type DisenoCasa,
} from '@/lib/mundo3d/casa';

const T = 64;
type Num = 'pisos' | 'techoEstilo' | 'material' | 'pared' | 'techo' | 'puerta' | 'marco' | 'ventana' | 'jardin';
type Bool = 'balcon' | 'toldo' | 'neon' | 'luz';

/** Pinta una textura (Uint32 RGBA) en el canvas, escalada y con pixeles nítidos. */
function pinta(g: CanvasRenderingContext2D, tex: Uint32Array, w: number, h: number, x: number, y: number, e: number) {
  const datos = new Uint8ClampedArray(w * h * 4); datos.set(new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength));
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d')!.putImageData(new ImageData(datos, w, h), 0, 0);
  g.imageSmoothingEnabled = false; g.drawImage(tmp, x, y, w * e, h * e);
}

/** Editor de la casita del Barrio: pisos, techo, material, colores, ventanas, extras y jardín, con la fachada en vivo. */
export function CasaEditor({ inicial, parcela }: { inicial: DisenoCasa; parcela: number | null }) {
  const [d, setD] = useState<DisenoCasa>(inicial);
  const [estado, setEstado] = useState<{ ok?: string; error?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const cv = lienzo.current; if (!cv) return;
    const g = cv.getContext('2d')!, W = cv.width, H = cv.height, suelo = 40;
    const cielo = g.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#120a20'); cielo.addColorStop(1, '#3a1d4a');
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f3a2e'; g.fillRect(0, H - suelo, W, suelo); g.fillStyle = '#2a4f3c'; for (let x = 0; x < W; x += 6) g.fillRect(x, H - suelo, 3, 2);
    const t = texturasCasa(d), th = t.frenteIzq.th;
    const e = Math.min(2.4, (H - suelo - 14) / th);
    const x0 = (W - T * 2 * e) / 2, y0 = H - suelo - th * e + 6;
    ([t.frenteIzq, t.frenteDer] as Cara[]).forEach((c, i) => pinta(g, c.tex, T, th, x0 + i * T * e, y0, e));
    const ej = 1.7;
    pinta(g, buzon(d), T, T, x0 - T * ej + 8, H - suelo - T * ej + 10, ej);
    const j = jardin(d.jardin);
    if (j) { const es = Math.min(3.4, ej * j.escala / 0.55); pinta(g, j.tex, T, T, x0 + T * 2 * e - T * es * 0.25, H - suelo - T * es + 10, es); }
  }, [d]);

  const guardar = async () => {
    setOcupado(true); setEstado(null);
    const { data, error } = await createClient().rpc('guardar_casa', { p_diseno: d });
    setOcupado(false);
    if (error) return setEstado({ error: error.message });
    setEstado({ ok: parcela === null ? `¡Listo! Tu casita está en la parcela ${Number(data) + 1} del Barrio.` : 'Casita guardada.' });
    router.refresh();
  };
  const quitar = async () => {
    if (!confirm('¿Quitar tu casita y dejar libre tu parcela?')) return;
    setOcupado(true); const { error } = await createClient().rpc('quitar_casa'); setOcupado(false);
    if (error) return setEstado({ error: error.message });
    setEstado({ ok: 'Quitaste tu casita. Puedes volver a construirla cuando quieras.' }); router.refresh();
  };
  const cambia = (k: Num | Bool, v: number | boolean) => setD((x) => ({ ...x, [k]: v }));
  const colores = (k: Num, titulo: string) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className="casa-colores">{COLORES_CASA.map(([c, n], i) => (
        <button key={c} type="button" className="casa-color" style={{ background: c }} aria-pressed={d[k] === i} aria-label={`${titulo}: ${n}`} title={n} onClick={() => cambia(k, i)} />
      ))}</div>
    </fieldset>
  );
  const opciones = (k: Num, titulo: string, lista: readonly string[], base = 0) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className="casa-opciones">{lista.map((n, i) => <button key={n} type="button" className="casa-opcion" aria-pressed={d[k] === i + base} onClick={() => cambia(k, i + base)}>{n}</button>)}</div>
    </fieldset>
  );
  const extra = (k: Bool, n: string, nota?: string) => (
    <label className="check"><input type="checkbox" checked={d[k]} onChange={(e) => cambia(k, e.target.checked)} /><span>{n}{nota && <small className="muted"> · {nota}</small>}</span></label>
  );
  return (
    <article className="card card--glass casa-editor" id="casa">
      <div className="form-head"><h2 className="form-title">Tu casita</h2><span className="chip-privado chip-publico">{parcela === null ? 'Sin construir' : `Parcela ${parcela + 1}`}</span></div>
      <p className="muted">Cada persona de la comunidad tiene una parcela en <b>El Barrio</b> del <Link href="/3d">Undefined 3D World</Link>. Diseña tu casita y aparecerá allá, con tu buzón y tu @usuario.</p>
      <canvas ref={lienzo} width={480} height={330} className="casa-vista" aria-label="Vista previa de la fachada de tu casita" />

      <div className="casa-grupo"><span className="casa-grupo-t">Estructura</span>
        {opciones('pisos', 'Pisos', PISOS, 1)}{opciones('techoEstilo', 'Techo', TECHOS)}{opciones('material', 'Muros', MATERIALES)}
      </div>
      <div className="casa-grupo"><span className="casa-grupo-t">Colores</span>
        {colores('pared', 'Pared')}{colores('techo', 'Techo')}{colores('puerta', 'Puerta y buzón')}{colores('marco', 'Marcos, cornisas y toldo')}
      </div>
      <div className="casa-grupo"><span className="casa-grupo-t">Detalles</span>
        {opciones('ventana', 'Ventanas', VENTANAS)}
        <div className="casa-extras">
          {extra('toldo', 'Toldo sobre la puerta')}
          {extra('balcon', 'Balcón', d.pisos > 1 ? 'en los pisos de arriba' : 'necesita 2 pisos o más')}
          {extra('neon', 'Tira de neón bajo el techo')}
          {extra('luz', 'Luces encendidas')}
        </div>
        {opciones('jardin', 'Jardín', JARDINES)}
      </div>

      <div className="casa-acciones">
        <button type="button" className="btn btn--accent" onClick={guardar} disabled={ocupado}>{ocupado ? 'Guardando…' : parcela === null ? 'Construir mi casita' : 'Guardar cambios'}</button>
        {parcela !== null && <Link className="btn btn--outline-light" href="/3d">Visitarla en el 3D World →</Link>}
        {parcela !== null && <button type="button" className="btn btn--ghost" onClick={quitar} disabled={ocupado}>Quitar casita</button>}
      </div>
      <p className={`form-status${estado?.error ? ' form-status--error' : ''}`} role="status">{estado?.error ?? estado?.ok}</p>
    </article>
  );
}
