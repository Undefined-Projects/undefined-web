import Link from 'next/link';
import { duracion, nombreDe, type Evento, type Fase, type FilaTabla } from '@/lib/eventos';
import { hora } from '@/lib/hora';
import { LogoEquipo } from './LogoEquipo';

/** Tabla de posiciones. Fases + tiempo: más fases y, en empate, quien llegó antes. Puntos: mayor puntaje. */
export function TablaPosiciones({ evento, filas, fases, resaltar }: { evento: Evento; filas: FilaTabla[]; fases: Fase[]; resaltar?: string | null }) {
  if (!filas.length) return <p className="muted">Todavía no hay {evento.modalidad === 'equipos' ? 'equipos inscritos' : 'participantes'}.</p>;
  const porFases = evento.calificacion === 'fases_tiempo';
  const puntuo = (f: FilaTabla) => (porFases ? (f.fases ?? 0) > 0 : f.puntos != null);
  return (
    <div className="tabla-wrap">
      <table className="tabla">
        <thead>
          <tr>
            <th scope="col" className="tabla-pos">#</th>
            <th scope="col">{evento.modalidad === 'equipos' ? 'Equipo' : 'Participante'}</th>
            {porFases && <th scope="col" className="tabla-fases-col">Fases</th>}
            <th scope="col" className="tabla-num">{porFases ? 'Total' : 'Puntos'}</th>
            {porFases && <th scope="col" className="tabla-num">Tiempo</th>}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const incompleto = evento.modalidad === 'equipos' && evento.estado !== 'finalizada' && (f.integrantes ?? 0) < evento.equipo_min;
            const top = puntuo(f) && f.posicion && f.posicion <= 3 ? ` is-top is-top-${f.posicion}` : '';
            return (
              <tr key={f.equipo_id} className={`${f.equipo_id === resaltar ? 'is-mine' : ''}${top}`}>
                <td className="tabla-pos mono">{puntuo(f) ? f.posicion : '—'}</td>
                <td>
                  <span className="tabla-eq-fila">{f.logo && <LogoEquipo logo={f.logo} nombre={f.nombre ?? ''} size={24} />}<strong className="tabla-eq">{f.nombre}</strong></span>
                  {f.proyecto && <span className="tabla-proy">{f.repo ? <a href={f.repo} target="_blank" rel="noreferrer">{f.proyecto} ↗</a> : f.proyecto}</span>}
                  {evento.modalidad === 'equipos' && (
                    <span className="tabla-miembros">
                      {f.miembros.map((m) => (
                        <span key={m.id}>{m.perfil ? <Link href={`/hackers/${m.perfil.usuario}`}>{nombreDe(m)}</Link> : nombreDe(m)}</span>
                      ))}
                      {incompleto && <span className="tag tag--warn">{f.integrantes}/{evento.equipo_min} mín.</span>}
                    </span>
                  )}
                </td>
                {porFases && (
                  <td className="tabla-fases-col">
                    <span className="dots" aria-label={`${f.fases} de ${fases.length} fases`}>
                      {fases.map((fa) => {
                        const a = f.avances.find((x) => x.fase_id === fa.id);
                        return <span key={fa.id} className={`dot${a ? ' is-on' : ''}`} title={`${fa.nombre}${a ? ` · ${hora(a.completada_en)}` : ''}`} />;
                      })}
                    </span>
                  </td>
                )}
                <td className="tabla-num mono">{porFases ? <><strong>{f.fases}</strong>/{fases.length}</> : <strong>{f.puntos ?? '—'}</strong>}</td>
                {porFases && <td className="tabla-num mono">{f.fases ? duracion(f.tiempo) : '—'}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="tabla-nota mono">
        {porFases ? 'Gana quien complete más fases. En empate, quien llegó antes a su última fase (tiempo desde el arranque).' : 'Gana el mayor puntaje.'}
      </p>
    </div>
  );
}
