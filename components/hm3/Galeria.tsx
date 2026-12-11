'use client';

import { useRef } from 'react';

export type Captura = { src: string; alt: string; pie: string };

/** Carrusel horizontal de capturas: deslizar, flechas del teclado o los botones. */
export function Galeria({ capturas }: { capturas: Captura[] }) {
  const reel = useRef<HTMLDivElement>(null);
  const paso = (dir: number) => {
    const r = reel.current;
    const f = r?.querySelector('figure');
    if (!r || !f) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.scrollBy({ left: dir * (f.clientWidth + 18), behavior: reduce ? 'auto' : 'smooth' });
  };
  return (
    <>
      <div className="hm3-galeria-ctrl">
        <button type="button" className="hm3-boton hm3-boton--2" aria-label="Anterior" onClick={() => paso(-1)}>◀</button>
        <button type="button" className="hm3-boton hm3-boton--2" aria-label="Siguiente" onClick={() => paso(1)}>▶</button>
      </div>
      <div
        ref={reel}
        className="hm3-reel"
        tabIndex={0}
        aria-label="Capturas del juego"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); paso(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); paso(-1); }
        }}
      >
        {capturas.map((c) => (
          <figure key={c.src}>
            <div className="hm3-shot"><img src={c.src} alt={c.alt} loading="lazy" width={1280} height={720} /></div>
            <figcaption className="hm3-pie">{c.pie}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
