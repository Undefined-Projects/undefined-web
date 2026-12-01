'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { COLORES_CASA, JARDINES, VENTANAS, buzon, jardin, texturasCasa, type DisenoCasa } from '@/lib/mundo3d/casa';

const T = 64, E = 2.5;

/** Editor de la casita del Barrio: colores, ventanas, luces y jardín, con la fachada en vivo. */
export function CasaEditor({ inicial, parcela }: { inicial: DisenoCasa; parcela: number | null }) {
  const [d, setD] = useState<DisenoCasa>(inicial);
  const [estado, setEstado] = useState<{ ok?: string; error?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const cv = lienzo.current; if (!cv) return;
    const g = cv.getContext('2d')!;
    const W = cv.width, H = cv.height;
    // Cielo de tormenta y pasto
    const cielo = g.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#1a0e2a'); cielo.addColorStop(1, '#3a1d4a');
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f3a2e'; g.fillRect(0, H - 34, W, 34); g.fillStyle = '#2a4f3c'; for (let x = 0; x < W; x += 6) g.fillRect(x, H - 34, 3, 2);
    const pinta = (tex: Uint32Array, x: number, y: number, e: number) => {
      const datos = new Uint8ClampedArray(T * T * 4); datos.set(new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength)); const img = new ImageData(datos, T, T);
      const tmp = document.createElement('canvas'); tmp.width = T; tmp.height = T; tmp.getContext('2d')!.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = false; g.drawImage(tmp, x, y, T * e, T * e);
    };
    const t = texturasCasa(d);
    const x0 = (W - T * E * 2) / 2, y0 = H - 34 - T * E + 8;
    pinta(t.puerta, x0, y0, E); pinta(t.ventana, x0 + T * E, y0, E);
    pinta(buzon(d), x0 - 78, H - 34 - T * 1.8 + 12, 1.8);
    const j = jardin(d.jardin); if (j) pinta(j, x0 + T * E * 2 - 36, H - 34 - T * 1.8 + 12, 1.8);
  }, [d]);

  const guardar = async () => {
    setOcupado(true); setEstado(null);
    const { data, error } = await createClient().rpc('guardar_casa', { p_pared: d.pared, p_techo: d.techo, p_puerta: d.puerta, p_ventana: d.ventana, p_luz: d.luz, p_jardin: d.jardin });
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
  const colores = (k: 'pared' | 'techo' | 'puerta', titulo: string) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className="casa-colores">{COLORES_CASA.map(([c, n], i) => (
        <button key={c} type="button" className="casa-color" style={{ background: c }} aria-pressed={d[k] === i} aria-label={`${titulo}: ${n}`} title={n} onClick={() => setD({ ...d, [k]: i })} />
      ))}</div>
    </fieldset>
  );
  const opciones = (k: 'ventana' | 'jardin', titulo: string, lista: readonly string[]) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className="casa-opciones">{lista.map((n, i) => <button key={n} type="button" className="casa-opcion" aria-pressed={d[k] === i} onClick={() => setD({ ...d, [k]: i })}>{n}</button>)}</div>
    </fieldset>
  );
  return (
    <article className="card card--glass casa-editor" id="casa">
      <div className="form-head"><h2 className="form-title">Tu casita</h2><span className="chip-privado chip-publico">{parcela === null ? 'Sin construir' : `Parcela ${parcela + 1}`}</span></div>
      <p className="muted">Cada persona de la comunidad tiene una parcela en <b>El Barrio</b> del <Link href="/3d">Undefined 3D World</Link>. Diseña tu casita y aparecerá allá, con tu buzón y tu @usuario.</p>
      <canvas ref={lienzo} width={460} height={250} className="casa-vista" aria-label="Vista previa de la fachada de tu casita" />
      {colores('pared', 'Pared')}{colores('techo', 'Techo')}{colores('puerta', 'Puerta y buzón')}
      {opciones('ventana', 'Ventanas', VENTANAS)}{opciones('jardin', 'Jardín', JARDINES)}
      <label className="check"><input type="checkbox" checked={d.luz} onChange={(e) => setD({ ...d, luz: e.target.checked })} /><span>Luces encendidas</span></label>
      <div className="casa-acciones">
        <button type="button" className="btn btn--accent" onClick={guardar} disabled={ocupado}>{ocupado ? 'Guardando…' : parcela === null ? 'Construir mi casita' : 'Guardar cambios'}</button>
        {parcela !== null && <Link className="btn btn--outline-light" href="/3d">Visitarla en el 3D World →</Link>}
        {parcela !== null && <button type="button" className="btn btn--ghost" onClick={quitar} disabled={ocupado}>Quitar casita</button>}
      </div>
      <p className={`form-status${estado?.error ? ' form-status--error' : ''}`} role="status">{estado?.error ?? estado?.ok}</p>
    </article>
  );
}
