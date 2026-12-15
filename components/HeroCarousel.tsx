'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { LogoMark } from './Brand';
import { SectionLink } from './SectionLink';
import { PixelAvatar } from './PixelAvatar';

export type HeroEvent = {
  slug: string;
  nombre: string;
  dia: string;
  mes: string;
  hora?: string | null;
  lugar?: string | null;
  descripcion?: string | null;
  abiertas?: boolean;
  /** Ilustración de pixel art de fondo (contenido.carrusel del evento), como la pantalla del resumen. */
  ilustracion?: string | null;
  /** Enlace propio (una serie de talleres agrupada); por defecto /eventos/<slug>. */
  href?: string;
};

/** Un evento ya pasado con su resumen (fotos, podio, crónica). */
export type HeroResumen = { slug: string; nombre: string; subtitulo?: string | null; imagen?: string | null; ilustracion?: boolean; fecha: string; cifras: [string, string][] };

/** Invitación a la comunidad: algunos avatares de quienes ya están. */
export type HeroComunidad = { avatares: { usuario: string; avatar: string | null }[] };

type Props = { tagline: string; comunidad: HeroComunidad; eventos: HeroEvent[]; resumen?: HeroResumen | null; intervalo?: number };

/** Ficha grande de inicio: carrusel automático (marca → próximos eventos → comunidad → resumen del último evento). */
export function HeroCarousel({ tagline, comunidad, eventos, resumen, intervalo = 10 }: Props) {
  const slides: { key: string; label: string; className?: string; node: ReactNode }[] = [
    {
      key: 'marca',
      label: 'Marca',
      className: 'hero-slide--marca',
      node: (
        <>
          <div className="hero-mark"><LogoMark size={212} /></div>
          <div className="hero-brand">
            <div className="hero-wordmark">Undefined</div>
            <p className="hero-tagline">{tagline}</p>
          </div>
        </>
      ),
    },
    ...eventos.map((e, i) => ({
      key: e.slug,
      label: `Próximo evento ${i + 1}`,
      className: e.ilustracion ? 'hero-slide--ilustrado' : undefined,
      node: (
        <>
          {e.ilustracion && <img className="hero-resumen-fondo hero-resumen-fondo--ilustracion" src={e.ilustracion} alt="" aria-hidden="true" />}
          <div className="hero-top"><span className="chip">Próximo evento</span></div>
          <div className="hero-event">
            <div className="date-block date-block--xl"><span>{e.dia}</span><small className="mono">{e.mes}</small></div>
            <div className="hero-event-text">
              <h3>{e.nombre}</h3>
              <span className="mono">{[e.lugar, e.hora].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
          <div className="hero-bottom">
            <p>{e.descripcion}</p>
            <SectionLink className="btn btn--accent" href={e.href ?? `/eventos/${e.slug}`}>{e.abiertas ? 'Inscribirme →' : 'Ver evento →'}</SectionLink>
          </div>
        </>
      ),
    })),
    {
      key: 'comunidad',
      label: 'Comunidad',
      className: 'hero-slide--comunidad',
      node: (
        <>
          <div className="hero-top"><span className="chip">Comunidad</span></div>
          <div className="hero-comunidad">
            <p className="hero-manifesto">Forma parte de Undefined</p>
            {comunidad.avatares.length > 0 && (
              <div className="hero-avatares" aria-hidden="true">
                {comunidad.avatares.map((a) => <PixelAvatar key={a.usuario} avatar={a.avatar} usuario={a.usuario} size={44} round={false} />)}
              </div>
            )}
          </div>
          <div className="hero-bottom">
            <p>Crea tu cuenta, diseña tu avatar de pixel y aparece en el mundo de la comunidad. Con ella te inscribes a los eventos y guardas tus resultados y constancias.</p>
            <div className="hero-acciones">
              <SectionLink className="btn btn--accent" href="/registro?next=/comunidad">Crear mi cuenta →</SectionLink>
              <SectionLink className="btn btn--outline-light" href="/comunidad">Ver la comunidad</SectionLink>
            </div>
          </div>
        </>
      ),
    },
    ...(resumen ? [{
      key: `resumen-${resumen.slug}`,
      label: `Resumen de ${resumen.nombre}`,
      className: 'hero-slide--resumen',
      node: (
        <>
          {resumen.imagen && <img className={`hero-resumen-fondo${resumen.ilustracion ? ' hero-resumen-fondo--ilustracion' : ''}`} src={resumen.imagen} alt="" aria-hidden="true" />}
          <div className="hero-top"><span className="chip">Así se vivió · {resumen.fecha}</span></div>
          <div className="hero-resumen">
            <h3>{resumen.nombre}</h3>
            {resumen.subtitulo && <p className="hero-resumen-sub">{resumen.subtitulo}</p>}
            {resumen.cifras.length > 0 && (
              <dl className="hero-resumen-cifras">{resumen.cifras.map(([v, k]) => <div key={k}><dt>{v}</dt><dd>{k}</dd></div>)}</dl>
            )}
          </div>
          <div className="hero-bottom">
            <p>Podio, crónica, fotos y todo lo que pasó esa noche.</p>
            <SectionLink className="btn btn--accent" href={`/eventos/${resumen.slug}`}>Ver el resumen →</SectionLink>
          </div>
        </>
      ),
    }] : []),
  ];
  const N = slides.length;
  const [cur, setCur] = useState(0);
  const paused = useRef(false);
  const touchX = useRef<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLElement>(null);

  const restart = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => { if (!paused.current) setCur((c) => (c + 1) % N); }, Math.max(3, intervalo) * 1000);
  }, [N, intervalo]);
  useEffect(() => { restart(); return () => window.clearInterval(timer.current); }, [restart]);

  const go = (i: number) => { setCur(((i % N) + N) % N); restart(); };

  return (
    <section
      ref={root}
      className="hero"
      aria-roledescription="carrusel"
      aria-label="Destacados"
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; }}
      onFocus={() => { paused.current = true; }}
      onBlur={() => { paused.current = false; }}
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; paused.current = true; }}
      onTouchEnd={(e) => {
        const x = e.changedTouches[0]?.clientX;
        if (touchX.current != null && x != null && Math.abs(x - touchX.current) > 40) go(cur + (x < touchX.current ? 1 : -1));
        touchX.current = null;
        paused.current = false;
      }}
    >
      <div className="hero-rule" aria-hidden="true"><span>Unidad Undefined / Chihuahua</span></div>
      {slides.map((s, i) => (
        <div key={s.key} className={`hero-slide${s.className ? ` ${s.className}` : ''}${i === cur ? ' is-active' : ''}`} aria-hidden={i !== cur} inert={i !== cur}>
          {s.node}
        </div>
      ))}
      <div className="hero-dots">
        {slides.map((s, i) => (
          <button key={s.key} type="button" aria-label={`Ir a: ${s.label}`} aria-current={i === cur} onClick={() => go(i)}>
            <span className={i === cur ? 'is-on' : ''} />
          </button>
        ))}
      </div>
    </section>
  );
}
