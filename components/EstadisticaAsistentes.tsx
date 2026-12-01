import type { ContenidoEvento } from '@/lib/contenido-evento';

type Datos = NonNullable<NonNullable<ContenidoEvento['resumen']>['asistentes']>;
const pct = (v: number, t: number) => (t ? Math.round((v * 100) / t) : 0);

/** Quién vino: cifras clave y barras horizontales (una sola serie, valor escrito en cada barra) con tabla accesible. */
export function EstadisticaAsistentes({ d }: { d: Datos }) {
  return (
    <section className="exp" id="asistentes">
      <div className="exp-barra"><span className="panel-id">Datos</span><span className="panel-name">Quién vino</span><span className="panel-stat">Estadística</span></div>
      <div className="exp-cuerpo">
        <h2 className="exp-titulo">Los cirujanos de la noche</h2>
        {d.tiles?.length ? (
          <div className="resumen-cifras">{d.tiles.map(([v, k]) => <div key={k} className="card card--glass stat"><strong>{v}</strong><span>{k}</span></div>)}</div>
        ) : null}
        <div className="graficas">
          {d.grupos?.map((g) => (
            <figure key={g.titulo} className="grafica">
              <figcaption><strong>{g.titulo}</strong>{g.nota && <span>{g.nota}</span>}</figcaption>
              {g.tipo === 'split' ? (
                <>
                  <div className="split" role="img" aria-label={g.barras.map(([k, v]) => `${k}: ${v} (${pct(v, g.total)}%)`).join(', ')}>
                    {g.barras.map(([k, v], i) => <span key={k} className={`split-seg split-seg--${i}`} style={{ flexGrow: v }} title={`${k}: ${v} personas (${pct(v, g.total)}%)`} />)}
                  </div>
                  <ul className="split-leyenda">
                    {g.barras.map(([k, v], i) => <li key={k}><span className={`split-punto split-seg--${i}`} />{k} <b>{pct(v, g.total)}%</b> <small>({v})</small></li>)}
                  </ul>
                </>
              ) : (
                <ul className="barras">
                  {g.barras.map(([k, v]) => {
                    const max = Math.max(...g.barras.map((b) => b[1]));
                    return (
                      <li key={k} title={`${k}: ${v} personas (${pct(v, g.total)}%)`}>
                        <span className="barra-k">{k}</span>
                        <span className="barra-pista"><span className="barra" style={{ width: `${(v / max) * 100}%` }} /></span>
                        <span className="barra-v">{pct(v, g.total)}% <small>({v})</small></span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </figure>
          ))}
        </div>
        <details className="tabla-datos">
          <summary>Ver como tabla</summary>
          <table className="tabla">
            <thead><tr><th>Dato</th><th>Categoría</th><th className="tabla-num">Personas</th><th className="tabla-num">%</th></tr></thead>
            <tbody>
              {d.grupos?.flatMap((g) => g.barras.map(([k, v], i) => (
                <tr key={g.titulo + k}><td>{i === 0 ? g.titulo : ''}</td><td>{k}</td><td className="tabla-num">{v}</td><td className="tabla-num">{pct(v, g.total)}%</td></tr>
              )))}
            </tbody>
          </table>
        </details>
        {d.fuente && <p className="mono muted fuente-datos">{d.fuente}</p>}
      </div>
    </section>
  );
}
