import Link from 'next/link';
import { dia, mes } from '@/lib/format';
import { diaLocal, hora } from '@/lib/hora';
import { ESTADOS, TIPOS, type Evento } from '@/lib/eventos';
import { leerContenido } from '@/lib/contenido-evento';

/** Renglón de evento: fecha, tipo, nombre, sede/hora y acción. Si el evento tiene ilustración (contenido.carrusel), va de fondo. */
export function EventoFila({ e, compacto = false }: { e: Evento; compacto?: boolean }) {
  const d = diaLocal(e.inicia_en);
  const abiertas = e.estado === 'inscripciones';
  const arte = leerContenido(e.contenido)?.carrusel ?? null;
  return (
    <div className={`${compacto ? 'card card--glass event-sm' : 'event-row'}${arte ? ' event--arte' : ''}`}>
      {arte && <img className="event-arte" src={arte} alt="" aria-hidden="true" loading="lazy" />}
      <div className={`date-block${compacto ? '' : ' date-block--dark'}`}><span>{dia(d)}</span><small>{mes(d)}</small></div>
      <div className="event-row-text">
        <span className="evento-tipo"><span className={`tipo tipo--${e.tipo}`}>{TIPOS[e.tipo]}</span>{e.estado !== 'proxima' && <span className="evento-estado">{ESTADOS[e.estado]}</span>}</span>
        <strong>{e.nombre}</strong>
        <span>{[e.sede, e.inicia_en ? hora(e.inicia_en) : null].filter(Boolean).join(' · ')}</span>
      </div>
      <Link className={`btn ${abiertas ? 'btn--accent' : 'btn--ghost'}`} href={`/eventos/${e.slug}`}>{abiertas ? 'Inscribirme →' : 'Ver →'}</Link>
    </div>
  );
}
