import Link from 'next/link';
import { SubHead } from './Layout';
import { Media } from './Brand';
import { PixelAvatar } from './PixelAvatar';
import { TablaPosiciones } from './TablaPosiciones';
import { Galeria, type Foto } from './Galeria';
import { LogoEquipo } from './LogoEquipo';
import { EstadisticaAsistentes } from './EstadisticaAsistentes';
import { EncuestaEvento } from './EncuestaEvento';
import { duracion, lugar, nombreDe, type Evento, type Fase, type FilaTabla } from '@/lib/eventos';
import type { Aliado, ContenidoEvento } from '@/lib/contenido-evento';
import { fechaCorta } from '@/lib/hora';

const MEDALLA = ['', '🥇', '🥈', '🥉'];
const DISTINCION: Record<string, string> = { '1': 'Primer lugar', '2': 'Segundo lugar', '3': 'Tercer lugar', mencion: 'Mención honorífica', especial: 'Premio especial' };
const ORDEN_DIST: Record<string, number> = { '1': 1, '2': 2, '3': 3, mencion: 4, especial: 5 };

/** Resumen de un evento que ya pasó: cifras, podio, crónica, galería y resultados completos. */
export function ResumenEvento({ ev, c, fases, tabla, fotos, asistentes }: {
  ev: Evento; c: ContenidoEvento | null; fases: Fase[]; tabla: FilaTabla[]; fotos: Foto[]; asistentes: number;
}) {
  const personas = tabla.reduce((n, t) => n + Math.max(t.miembros.length, t.integrantes ?? 0), 0);
  const hayResultados = tabla.some((t) => (t.fases ?? 0) > 0 || t.puntos != null);
  // Premios anunciados (resumen.reconocimientos) mandan sobre la tabla; si no hay, se usa la posición calculada.
  const premio = new Map((c?.resumen?.reconocimientos ?? []).map(([n, d]) => [n.toLowerCase(), d]));
  const distDe = (t: FilaTabla) => premio.get((t.nombre ?? '').toLowerCase()) ?? (lugar(t, 'finalizada') ? String(t.posicion) : undefined);
  const podio = premio.size
    ? (['1', '2', '3'] as const).map((d) => tabla.find((t) => distDe(t) === d)).filter((t): t is FilaTabla => !!t)
    : tabla.filter((t) => lugar(t, 'finalizada')).slice(0, 3);
  const menciones = tabla.filter((t) => distDe(t) === 'mencion');
  const notaDe = new Map((c?.resumen?.reconocimientos ?? []).map(([n, , nota]) => [n.toLowerCase(), nota]));
  const especiales = tabla.filter((t) => distDe(t) === 'especial');
  const lugarDe = (t: FilaTabla) => Number(distDe(t)) || 0;
  const premioDe = (clave: string) => Object.entries(r?.premios ?? {}).find(([k]) => k.toLowerCase() === clave.toLowerCase())?.[1];
  const completadas = tabla.reduce((n, t) => n + (t.fases ?? 0), 0);
  const competencia = ev.calificacion !== 'asistencia';
  const r = c?.resumen;
  const cifras: [string, string][] = [
    ...(r?.destacados?.filter(([, k]) => /^participantes$/i.test(k)) ?? []),
    ...(ev.modalidad === 'equipos' ? [[String(tabla.length), 'Equipos']] as [string, string][] : []),
    ...(r?.destacados?.some(([, k]) => /^participantes$/i.test(k)) ? [] : [[String(personas), ev.modalidad === 'equipos' ? 'En equipos' : 'Participantes']] as [string, string][]),
    ...(asistentes ? [[String(asistentes), 'Asistieron']] as [string, string][] : []),
    ...(ev.calificacion === 'fases_tiempo' && fases.length ? (hayResultados ? [[`${completadas}`, `Sistemas aislados (de ${fases.length * tabla.length})`]] : [[String(fases.length), 'Sistemas']]) as [string, string][] : []),
    ...(r?.destacados?.filter(([, k]) => !/^participantes$/i.test(k)) ?? []),
  ];
  const indice: [string, string, boolean][] = [
    ['podio', 'Podio', competencia && (podio.length > 0 || menciones.length > 0 || especiales.length > 0)],
    ['cronica', 'Crónica', !!(r && (r.titulo || r.parrafos?.length))],
    ['asistentes', 'Quién vino', !!r?.asistentes],
    ['encuesta', 'Encuesta', !!r?.encuesta],
    ['juego', 'El juego', !!r?.juego],
    ['galeria', 'Galería', fotos.length > 0],
    ['equipos', 'Equipos', ev.modalidad === 'equipos' && tabla.length > 0],
    ['aliados', 'Aliados', !!(c?.aliados?.organizan?.length || c?.aliados?.apoyan?.length)],
  ];
  return (
    <>
      <nav className="indice-evento" aria-label="Secciones del resumen">
        {indice.filter(([, , si]) => si).map(([id, n], i) => <a key={id} href={`#${id}`}><b>{i + 1}</b>{n}</a>)}
      </nav>
      {/* Portada: el póster oficial (imagen del evento) completo; si no hay, la primera foto. */}
      {ev.imagen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ev.imagen} alt={`Póster de ${ev.nombre}`} className="resumen-poster" />
      ) : fotos[0] ? <Media src={fotos[0].url} alt={ev.nombre} className="evento-imagen" /> : null}
      <div className="resumen-cifras">
        {cifras.map(([v, k]) => <div key={k} className="card card--glass stat"><strong>{v}</strong><span>{k}</span></div>)}
      </div>

      {competencia && (podio.length > 0 || menciones.length > 0 || especiales.length > 0) && (
        <>
          <span id="podio" className="ancla" />
          <SubHead title="Podio" sub={premio.size ? 'Los equipos ganadores de la noche.' : ev.calificacion === 'fases_tiempo' ? 'Más sistemas aislados; en empate, quien llegó antes.' : 'Mayor puntaje.'} />
          <div className="podio">
            {[podio[1], podio[0], podio[2]].map((t) => t && (
              <article key={t.equipo_id} className={`podio-lugar podio-lugar--${lugarDe(t)}`}>
                <span className="podio-medalla">{MEDALLA[lugarDe(t)]}</span>
                <span className="podio-n">{DISTINCION[String(lugarDe(t))]}</span>
                <LogoEquipo logo={t.logo} nombre={t.nombre ?? ''} size={64} />
                <strong>{t.nombre}</strong>
                {hayResultados && <span className="mono">{ev.calificacion === 'fases_tiempo' ? `${t.fases}/${fases.length} sistemas · ${duracion(t.tiempo)}` : `${t.puntos} pts`}</span>}
                <span className="mono muted">{t.integrantes} integrantes</span>
                {premioDe(String(lugarDe(t))) && <span className="podio-premio">◆ {premioDe(String(lugarDe(t)))}</span>}
                {ev.modalidad === 'equipos' && (
                  <span className="podio-miembros">
                    {t.miembros.map((m) => m.perfil
                      ? <Link key={m.id} href={`/hackers/${m.perfil.usuario}`} title={nombreDe(m)}><PixelAvatar avatar={m.perfil.avatar} usuario={m.perfil.usuario} size={26} /></Link>
                      : <span key={m.id} className="mono">{nombreDe(m)}</span>)}
                  </span>
                )}
                <span className="podio-base" />
              </article>
            ))}
          </div>
          {menciones.length > 0 && (
            <div className="menciones">
              <span className="eyebrow">Mención honorífica</span>
              <ul>{menciones.map((t) => <li key={t.equipo_id}><LogoEquipo logo={t.logo} nombre={t.nombre ?? ''} size={44} /><strong>{t.nombre}</strong></li>)}</ul>
            </div>
          )}
          {especiales.length > 0 && (
            <div className="menciones menciones--especial">
              <span className="eyebrow">Premio especial</span>
              <ul>{especiales.map((t) => (
                <li key={t.equipo_id}>
                  <LogoEquipo logo={t.logo} nombre={t.nombre ?? ''} size={44} />
                  <span><strong>{t.nombre}</strong>{notaDe.get((t.nombre ?? '').toLowerCase()) && <small>{notaDe.get((t.nombre ?? '').toLowerCase())}</small>}{premioDe(t.nombre ?? '') && <small className="premio-linea">Premio: {premioDe(t.nombre ?? '')}</small>}</span>
                </li>
              ))}
              {premioDe('bypass') && (
                <li>
                  <span className="bypass-icono" aria-hidden="true">♥</span>
                  <span><strong>Final de BYPASS</strong><small>Los 8 mejores del minijuego, en vivo</small><small className="premio-linea">Premio: {premioDe('bypass')}</small></span>
                </li>
              )}</ul>
            </div>
          )}
        </>
      )}

      {competencia && !hayResultados && !premio.size && tabla.length > 0 && (
        <p className="registro-ayuda">» Los resultados de la noche se están capturando. Aquí aparecerán el podio y la tabla completa.</p>
      )}

      {r && (r.titulo || r.parrafos?.length) ? (
        <section className="exp" id="cronica">
          <div className="exp-barra"><span className="panel-id">Crónica</span><span className="panel-name">Cómo se vivió</span><span className="panel-stat">{fechaCorta(ev.inicia_en)}</span></div>
          <div className="exp-cuerpo">
            {r.titulo && <h2 className="exp-titulo">{r.titulo}</h2>}
            <div className="exp-texto">{r.parrafos?.map((p, i) => <p key={i}>{p}</p>)}</div>
            {r.cronologia?.length ? (
              <>
                <span className="eyebrow">Así fue la noche</span>
                <ol className="tiempos tiempos--cronica">
                  {r.cronologia.map(([h, n, t]) => <li key={h}><span className="tiempo-h">{h}</span><strong>{n}</strong><span>{t}</span></li>)}
                </ol>
              </>
            ) : null}
            {r.video && <a className="btn btn--ghost" href={r.video} target="_blank" rel="noreferrer">▸ Ver el video</a>}
          </div>
        </section>
      ) : null}

      {r?.asistentes && <EstadisticaAsistentes d={r.asistentes} />}
      {r?.encuesta && <EncuestaEvento e={r.encuesta} />}

      {r?.juego && (
        <section className="exp" id="juego">
          <div className="exp-barra"><span className="panel-id">Juego</span><span className="panel-name">La plataforma</span>{r.juego.recorrido?.length ? <span className="panel-stat">{r.juego.recorrido.length} fases</span> : null}</div>
          <div className="exp-cuerpo">
            {r.juego.titulo && <h2 className="exp-titulo">{r.juego.titulo}</h2>}
            <div className="exp-texto">{r.juego.intro?.map((p, i) => <p key={i}>{p}</p>)}</div>
            {r.juego.puestos?.length ? (
              <div className="roles">
                {r.juego.puestos.map(([n, apodo, t]) => (
                  <article key={n} className="rol"><span className="rol-puesto">{apodo}</span><h3>{n}</h3><p>{t}</p></article>
                ))}
              </div>
            ) : null}
            {r.juego.recorrido?.length ? (
              <>
                <span className="eyebrow">El recorrido</span>
                <ol className="sistemas recorrido">
                  {r.juego.recorrido.map(([parte, fase, concepto, t], i) => (
                    <li key={fase} className="sistema">
                      <span className="sistema-n">{/^coraz/i.test(parte) ? '♥' : i + 1}</span>
                      <div>
                        <span className="recorrido-parte">{parte}</span>
                        <strong>{fase}</strong>
                        <span className="sistema-tema">{concepto}</span>
                        <p>{t}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
            {r.juego.sala?.length ? (
              <>
                <span className="eyebrow">Lo que pasaba en la sala</span>
                <dl className="sala">{r.juego.sala.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              </>
            ) : null}
          </div>
        </section>
      )}

      {fotos.length > 0 && (
        <>
          <span id="galeria" className="ancla" />
          <SubHead title="Galería" sub={`${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'} del evento.`} />
          <Galeria fotos={fotos} drive={r?.fotos_drive} />
        </>
      )}

      {ev.modalidad === 'equipos' && tabla.length > 0 && (
        <>
          <span id="equipos" className="ancla" />
          <SubHead title="Los equipos" sub={`${tabla.length} equipos operaron esa noche.`} />
          <ul className="equipos-grid">
            {[...tabla].sort((a, b) => (ORDEN_DIST[distDe(a) ?? ''] ?? 9) - (ORDEN_DIST[distDe(b) ?? ''] ?? 9) || (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')).map((t) => (
              <li key={t.equipo_id} className={`equipo-ficha${distDe(t) ? ` equipo-ficha--premio equipo-ficha--${distDe(t)}` : ''}`}>
                {distDe(t) && <span className="equipo-premio">{distDe(t) === 'mencion' ? '★ Mención' : distDe(t) === 'especial' ? '◆ Premio especial' : `${MEDALLA[Number(distDe(t))]} ${DISTINCION[distDe(t)!]}`}</span>}
                <LogoEquipo logo={t.logo} nombre={t.nombre ?? ''} size={56} />
                <strong>{t.nombre}</strong>
                <span className="mono muted">{t.integrantes} {t.integrantes === 1 ? 'integrante' : 'integrantes'}</span>
                {distDe(t) === 'especial' && notaDe.get((t.nombre ?? '').toLowerCase()) && <span className="equipo-nota">{notaDe.get((t.nombre ?? '').toLowerCase())}</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      {competencia && hayResultados && (
        <>
          <SubHead title="Resultados completos" sub={null} />
          <TablaPosiciones evento={ev} filas={tabla} fases={fases} />
        </>
      )}

      {fases.length > 0 && !r?.juego?.recorrido?.length && (
        <>
          <SubHead title={c?.fases?.titulo ? 'Los sistemas' : 'Fases'} sub="Lo que se abrió durante la noche." />
          <ol className="sistemas sistemas--chico">
            {fases.map((f) => {
              const n = tabla.filter((t) => t.avances.some((a) => a.fase_id === f.id)).length;
              return (
                <li key={f.id} className="sistema">
                  <span className="sistema-n">{f.orden}</span>
                  <div>
                    <strong>{f.nombre}</strong>
                    {f.tema && <span className="sistema-tema">{f.tema}</span>}
                    {hayResultados ? <p className="mono muted">{n} de {tabla.length} {tabla.length === 1 ? 'equipo lo aisló' : 'equipos lo aislaron'}</p> : f.descripcion && <p>{f.descripcion}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {(c?.aliados?.organizan?.length || c?.aliados?.apoyan?.length) ? (
        <section className="aliados-evento" id="aliados" aria-label="Aliados del evento">
          {c.aliados?.organizan?.length ? <div><span className="eyebrow">Organizan</span><ul className="logos-aliados logos-aliados--org">{c.aliados.organizan.map((a, i) => <LogoAliado key={i} a={a} />)}</ul></div> : null}
          {c.aliados?.apoyan?.length ? <div><span className="eyebrow">Con el apoyo de</span><ul className="logos-aliados">{c.aliados.apoyan.map((a, i) => <LogoAliado key={i} a={a} />)}</ul></div> : null}
        </section>
      ) : null}
      {c?.cierre && <footer className="evento-cierre"><p>{c.cierre}</p>{c.organizan && <p className="mono muted">{c.organizan}</p>}</footer>}
    </>
  );
}

/** Logo de un aliado sobre placa blanca (los logos vienen sobre blanco); sin logo, su nombre. */
function LogoAliado({ a }: { a: Aliado }) {
  const { nombre, logo, url } = typeof a === 'string' ? { nombre: a, logo: undefined, url: undefined } : a;
  // eslint-disable-next-line @next/next/no-img-element
  const contenido = logo ? <img src={logo} alt={nombre} title={nombre} loading="lazy" /> : <span>{nombre}</span>;
  return <li className={`logo-aliado${logo ? '' : ' logo-aliado--texto'}`}>{url ? <a href={url} target="_blank" rel="noreferrer">{contenido}</a> : contenido}</li>;
}
