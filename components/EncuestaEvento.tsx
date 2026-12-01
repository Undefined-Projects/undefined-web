import type { Encuesta } from '@/lib/contenido-evento';

const pct = (v: number, t: number) => (t ? Math.round((v * 100) / t) : 0);

/** Barras horizontales de una sola serie con el valor escrito (mismo estilo que la estadística de asistentes). */
function Barras({ barras, total }: { barras: [string, number][]; total: number }) {
  const max = Math.max(1, ...barras.map((b) => b[1]));
  return (
    <ul className="barras">
      {barras.map(([k, v]) => (
        <li key={k} title={`${k}: ${v} (${pct(v, total)}%)`}>
          <span className="barra-k">{k}</span>
          <span className="barra-pista"><span className="barra" style={{ width: `${(v / max) * 100}%` }} /></span>
          <span className="barra-v">{pct(v, total)}% <small>({v})</small></span>
        </li>
      ))}
    </ul>
  );
}

/** Encuesta de salida: calificaciones, lo favorito, la dificultad, lo que hay que mejorar y citas anónimas. */
export function EncuestaEvento({ e }: { e: Encuesta }) {
  const menciones = (e.mejoras ?? []).reduce((s, [, v]) => s + v, 0);
  return (
    <section className="exp" id="encuesta">
      <div className="exp-barra"><span className="panel-id">Encuesta</span><span className="panel-name">Lo que dijeron</span><span className="panel-stat">{e.n} respuestas</span></div>
      <div className="exp-cuerpo">
        <h2 className="exp-titulo">El diagnóstico de los cirujanos</h2>
        {e.tiles?.length ? <div className="resumen-cifras">{e.tiles.map(([v, k]) => <div key={k} className="card card--glass stat"><strong>{v}</strong><span>{k}</span></div>)}</div> : null}

        <div className="graficas">
          {e.calificaciones?.map((c) => (
            <figure key={c.titulo} className="grafica">
              <figcaption><strong>{c.titulo}</strong><span>Promedio {c.promedio}/5 · {e.n} respuestas</span></figcaption>
              <Barras barras={c.barras.map(([k, v]) => [`${k} de 5`, v])} total={e.n} />
            </figure>
          ))}
          {e.favorito?.length ? (
            <figure className="grafica">
              <figcaption><strong>Parte favorita del evento</strong></figcaption>
              <Barras barras={e.favorito} total={e.n} />
            </figure>
          ) : null}
          {e.dificultad?.fases.length ? (
            <figure className="grafica">
              <figcaption><strong>Dificultad por fase</strong>{e.dificultad.nota && <span>{e.dificultad.nota}</span>}</figcaption>
              <ul className="barras">
                {e.dificultad.fases.map(([fase, tema, prom, n]) => (
                  <li key={fase} title={`${fase}: ${prom}/5 (${n} respuestas)`}>
                    <span className="barra-k">{fase}<br /><small className="muted">{tema}</small></span>
                    <span className="barra-pista"><span className="barra" style={{ width: `${(Number(prom) / 5) * 100}%` }} /></span>
                    <span className="barra-v">{prom}<small>/5</small></span>
                  </li>
                ))}
              </ul>
              {e.comprension && <p className="grafica-pie">{e.comprension.texto} Promedio: <b>{e.comprension.promedio}/5</b>.</p>}
            </figure>
          ) : null}
          {e.dificil?.length ? (
            <figure className="grafica">
              <figcaption><strong>Lo más difícil</strong><span>Respuestas abiertas agrupadas por tema.</span></figcaption>
              <Barras barras={e.dificil} total={e.n} />
            </figure>
          ) : null}
          {e.mejoras?.length ? (
            <figure className="grafica">
              <figcaption><strong>Cómo lo mejoramos</strong><span>Menciones por tema; una respuesta puede tocar varios.</span></figcaption>
              <Barras barras={e.mejoras} total={menciones} />
            </figure>
          ) : null}
        </div>

        {e.citas?.length ? (
          <div className="citas">
            {e.citas.map((c, i) => <blockquote key={i} className={i === 0 ? 'cita cita--grande' : 'cita'}>“{c}”<cite>— Participante</cite></blockquote>)}
          </div>
        ) : null}

        {e.conclusiones && (
          <div className="conclusiones">
            {([['funciono', 'Lo que funcionó'], ['ajustar', 'Lo que hay que ajustar'], ['proxima', 'Para la próxima']] as const).map(([k, t]) => e.conclusiones?.[k]?.length ? (
              <div key={k} className={`conclusion conclusion--${k}`}><span className="eyebrow">{t}</span><ul>{e.conclusiones[k]!.map((x) => <li key={x}>{x}</li>)}</ul></div>
            ) : null)}
          </div>
        )}
        {e.fuente && <p className="mono muted fuente-datos">{e.fuente}</p>}
      </div>
    </section>
  );
}
