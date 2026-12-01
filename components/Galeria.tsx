'use client';
import { useEffect, useState } from 'react';

export type Foto = { id: string; url: string; pie: string | null };

/** Nombre de la foto a partir de su archivo ("…/galeria/1-IMG_5869.webp" → "1-IMG_5869"). */
const nombreFoto = (url: string) => decodeURIComponent(url.split('/').pop() ?? '').replace(/\.[^.]+$/, '');

/** Galería de fotos del evento con visor a pantalla completa (flechas y Esc). */
export function Galeria({ fotos, inicial = 13, drive }: { fotos: Foto[]; inicial?: number; drive?: string }) {
  const [i, setI] = useState<number | null>(null);
  const [todas, setTodas] = useState(fotos.length <= inicial + 3);
  const visibles = todas ? fotos : fotos.slice(0, inicial);
  useEffect(() => {
    if (i === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setI(null);
      if (e.key === 'ArrowRight') setI((v) => (v === null ? v : (v + 1) % fotos.length));
      if (e.key === 'ArrowLeft') setI((v) => (v === null ? v : (v - 1 + fotos.length) % fotos.length));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [i, fotos.length]);
  return (
    <>
      <div className="galeria">
        {visibles.map((f, n) => (
          <button key={f.id} type="button" className={`galeria-foto${n === 0 ? ' galeria-foto--grande' : ''}`} onClick={() => setI(n)} aria-label={f.pie ?? `Foto ${n + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.url} alt={f.pie ?? ''} loading="lazy" />
            {f.pie && <span className="galeria-pie">{f.pie}</span>}
          </button>
        ))}
      </div>
      <div className="galeria-acciones">
        {!todas && <button type="button" className="btn btn--ghost" onClick={() => setTodas(true)}>Ver las {fotos.length} fotos ▾</button>}
        {drive && <a className="btn btn--accent" href={drive} target="_blank" rel="noreferrer">Ver en Google Drive ↗</a>}
      </div>
      {i !== null && (
        <div className="visor" role="dialog" aria-modal="true" aria-label="Visor de fotos" onClick={() => setI(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="visor-nombre">{nombreFoto(fotos[i].url)}</span>
          <img src={fotos[i].url} alt={fotos[i].pie ?? nombreFoto(fotos[i].url)} onClick={(e) => e.stopPropagation()} />
          <div className="visor-barra" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setI((i - 1 + fotos.length) % fotos.length)}>◂ Ant</button>
            <span>{i + 1} / {fotos.length}{fotos[i].pie ? ` · ${fotos[i].pie}` : ''}</span>
            <button type="button" onClick={() => setI((i + 1) % fotos.length)}>Sig ▸</button>
            <button type="button" onClick={() => setI(null)}>Cerrar [Esc]</button>
          </div>
        </div>
      )}
    </>
  );
}
