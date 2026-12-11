import Link from 'next/link';
import { PixelAvatar } from './PixelAvatar';
import type { FilaRanking } from '@/lib/puntos';

/** Tabla de puntos acumulados por persona (global o de una serie). */
export function RankingTabla({ filas, talleres = true, retos = false, vacio }: { filas: FilaRanking[]; talleres?: boolean; retos?: boolean; vacio: string }) {
  if (!filas.length) return <p className="muted">{vacio}</p>;
  return (
    <div className="tabla-wrap">
      <table className="tabla">
        <thead>
          <tr>
            <th className="tabla-pos">#</th><th>Hacker</th>
            <th className="tabla-num">Eventos</th>{talleres && <th className="tabla-num">Talleres</th>}
            <th className="tabla-num tabla-fases-col">Fases</th><th className="tabla-num">Podios</th>{retos && <th className="tabla-num">Retos</th>}{retos && <th className="tabla-num" title="Puntos del concurso de casitas del Barrio">Barrio</th>}<th className="tabla-num">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((h, i) => (
            <tr key={h.usuario} className={i < 3 ? `is-top is-top-${i + 1}` : ''}>
              <td className="tabla-pos mono">{i + 1}</td>
              <td>
                <Link className="ranking-persona" href={`/hackers/${h.usuario}`}>
                  <PixelAvatar avatar={h.avatar} usuario={h.usuario} size={28} />
                  <span><strong className="tabla-eq">{h.nombre}</strong><span className="mono muted">@{h.usuario}</span></span>
                </Link>
              </td>
              <td className="tabla-num mono">{h.eventos}</td>{talleres && <td className="tabla-num mono">{h.talleres}</td>}
              <td className="tabla-num mono tabla-fases-col">{h.fases}</td><td className="tabla-num mono">{h.podios}</td>{retos && <td className="tabla-num mono">{h.retos}</td>}{retos && <td className="tabla-num mono">{h.barrio}</td>}
              <td className="tabla-num mono"><strong>{h.puntos}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
