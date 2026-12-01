import Link from 'next/link';
import { duracion, lugar, TIPOS, type ItemHistorial } from '@/lib/eventos';

const MEDALLA = ['', '🥇', '🥈', '🥉'];

/** Eventos en los que participó una persona: resultado y, si asistió, su constancia. */
export function Historial({ items, vacio, constancias = false }: { items: ItemHistorial[]; vacio: string; constancias?: boolean }) {
  if (!items.length) return <p className="muted">{vacio}</p>;
  return (
    <ul className="historial">
      {items.map((h) => {
        const ev = h.evento;
        if (!ev) return null;
        const l = lugar(h.pos, ev.estado);
        let res: string;
        if (ev.estado !== 'finalizada') res = ev.estado === 'en_curso' ? 'En curso' : 'Inscrito';
        else if (ev.calificacion === 'asistencia') res = h.asistio ? 'Asistió' : 'No asistió';
        else if (ev.calificacion === 'puntos') res = h.pos?.puntos != null ? `#${h.pos.posicion} · ${h.pos.puntos} pts` : 'Participó';
        else res = h.pos?.fases ? `#${h.pos.posicion} · ${h.pos.fases} fases · ${duracion(h.pos.tiempo)}` : 'Participó';
        return (
          <li key={h.id} className="historial-row">
            <Link href={`/eventos/${ev.slug}`} className="historial-ed">{ev.nombre}</Link>
            <span className="historial-eq">
              {ev.calificacion !== 'asistencia' && !h.pos?.nombre?.startsWith('@') ? h.pos?.nombre : TIPOS[ev.tipo]}
              {h.capitan && h.pos && !h.pos.nombre?.startsWith('@') ? <span className="tag">capitán</span> : null}
            </span>
            <span className="mono historial-res">
              {l ? `${MEDALLA[l]} ` : ''}{res}
              {constancias && h.asistio && <> · <a href={`/constancias/${h.id}`} target="_blank" rel="noreferrer">Constancia PDF ↓</a></>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
