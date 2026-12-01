import Link from 'next/link';
import { dia, mes } from '@/lib/format';
import { diaLocal, hora } from '@/lib/hora';
import { ESTADOS, TIPOS, type Evento } from '@/lib/eventos';

/** Renglón de evento: fecha, tipo, nombre, sede/hora y acción. */
export function EventoFila({ e, compacto = false }: { e: Evento; compacto?: boolean }) {
  const d = diaLocal(e.inicia_en);
  const abiertas = e.estado === 'inscripciones';
  return (
    <div className={compacto ? 'card card--glass event-sm' : 'event-row'}>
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
