import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageShell, SubHead } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { CALIFICACIONES, ESTADOS, MODALIDADES, TIPOS, duracion, getFases, getTabla, nombreDe } from '@/lib/eventos';
import { alternarAsistencia, alternarAvance, asignarEquipo, editarFoto, subirFotos, guardarContenido, guardarEvento, guardarFases, guardarPuntos, registrarAvance } from '@/lib/actions/admin';
import { aInput, hora } from '@/lib/hora';
import { headHack } from '@/lib/heads';

export const metadata: Metadata = { title: 'Organizadores', robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ evento: string }> }) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: ev } = await supabase.from('eventos').select('*').eq('slug', (await params).evento).maybeSingle();
  if (!ev) notFound();
  const [fases, tabla, { data: sinEquipo }] = await Promise.all([
    getFases(ev.id), getTabla(ev.id),
    supabase.from('sin_equipo').select('perfil_id, creado_en, perfil:perfiles(usuario, nombre)').eq('evento_id', ev.id).order('creado_en'),
  ]);
  const { data: fotos } = await supabase.from('evento_fotos').select('id, url, pie').eq('evento_id', ev.id).order('orden');
  const huecos = Math.max(fases.length + 2, 5);
  const personas = tabla.flatMap((t) => t.miembros.map((m) => ({ ...m, equipo: t.nombre })));
  const asistentes = personas.filter((m) => m.asistio).length;

  return (
    <PageShell head={headHack(ev.nombre, 'ADMIN')} estado={`${TIPOS[ev.tipo]} · ${ESTADOS[ev.estado]}`} back={{ href: '/admin', label: 'Eventos' }}
      bajada={<span className="row-actions">
        <Link className="text-link" href={`/eventos/${ev.slug}`}>Ver página pública →</Link>
        <a className="btn btn--accent" href={`/admin/${ev.slug}/participantes`} download>Descargar participantes (CSV)</a>
      </span>}>
      <div className="grid-2">
        <ActionForm action={guardarEvento} submit="Guardar evento">
          <h2 className="form-title">Evento</h2>
          <input type="hidden" name="slug" value={ev.slug} />
          <label className="field"><span>Nombre</span><input name="nombre" required defaultValue={ev.nombre} /></label>
          <div className="form-row">
            <label className="field"><span>Estado</span>
              <select name="estado" defaultValue={ev.estado}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <label className="field"><span>Cupo ({ev.modalidad === 'equipos' ? 'equipos' : 'personas'})</span><input name="cupo" type="number" min={1} defaultValue={ev.cupo ?? ''} placeholder="Sin límite" /></label>
          </div>
          <div className="form-row">
            <label className="field"><span>Modalidad</span>
              <select name="modalidad" defaultValue={ev.modalidad}>{Object.entries(MODALIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <label className="field"><span>Calificación</span>
              <select name="calificacion" defaultValue={ev.calificacion}>{Object.entries(CALIFICACIONES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
          </div>
          <div className="form-row">
            <label className="field"><span>Mín. por equipo</span><input name="equipo_min" type="number" min={1} max={20} defaultValue={ev.equipo_min} /></label>
            <label className="field"><span>Máx. por equipo</span><input name="equipo_max" type="number" min={1} max={20} defaultValue={ev.equipo_max} /></label>
          </div>
          <div className="form-row">
            <label className="field"><span>Inicia (hora Chihuahua)</span><input name="inicia_en" type="datetime-local" defaultValue={aInput(ev.inicia_en)} /></label>
            <label className="field"><span>Termina</span><input name="termina_en" type="datetime-local" defaultValue={aInput(ev.termina_en)} /></label>
          </div>
          <label className="field"><span>Sede</span><input name="sede" defaultValue={ev.sede ?? ''} /></label>
          <label className="field"><span>Descripción</span><textarea name="descripcion" defaultValue={ev.descripcion ?? ''} /></label>
          <label className="field"><span>Imagen (JPG, PNG o WebP · máx. 5 MB)</span><input name="imagen" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          {ev.imagen && <label className="check"><input type="checkbox" name="quitar_imagen" /><span>Quitar la imagen actual (<a href={ev.imagen} target="_blank" rel="noreferrer">ver</a>)</span></label>}
          <label className="check"><input type="checkbox" name="destacado" defaultChecked={ev.destacado} /><span>Mostrar en el carrusel de inicio (mientras no haya finalizado)</span></label>
          <p className="mono muted">Los integrantes por equipo solo aplican a la modalidad por equipos. El tiempo de desempate se mide desde el inicio.</p>
        </ActionForm>

        {ev.calificacion === 'fases_tiempo' ? (
          <ActionForm action={guardarFases} submit="Guardar fases">
            <h2 className="form-title">Fases</h2>
            <input type="hidden" name="slug" value={ev.slug} />
            {Array.from({ length: huecos }, (_, i) => (
              <div key={i} className="fase-admin">
                <label className="field field--row"><span className="mono">{String(i + 1).padStart(2, '0')}</span>
                  <input name="fase" defaultValue={fases[i]?.nombre ?? ''} placeholder={i < fases.length ? '' : 'Nueva fase (opcional)'} />
                </label>
                <div className="form-row">
                  <label className="field"><span>Tema</span><input name="tema" defaultValue={fases[i]?.tema ?? ''} placeholder="Ej. Condicionales" /></label>
                  <label className="field"><span>Descripción</span><input name="descripcion_fase" defaultValue={fases[i]?.descripcion ?? ''} /></label>
                </div>
              </div>
            ))}
            <p className="mono muted">Deja vacía una fase para borrarla. Borrar una fase borra también sus registros.</p>
          </ActionForm>
        ) : (
          <article className="card card--glass value">
            <span className="eyebrow">Resumen</span>
            <div className="kv"><span className="kv-k">Inscritos</span><span>{personas.length} {personas.length === 1 ? 'persona' : 'personas'}{ev.modalidad === 'equipos' ? ` en ${tabla.length} equipos` : ''}</span></div>
            <div className="kv"><span className="kv-k">Asistieron</span><span>{asistentes}</span></div>
            <div className="kv"><span className="kv-k">Calificación</span><span>{CALIFICACIONES[ev.calificacion]}</span></div>
          </article>
        )}
      </div>

      {ev.calificacion === 'fases_tiempo' && (
        <>
          <SubHead title="Avance" sub="Toca una casilla para marcar la fase como completada ahora mismo. Vuelve a tocarla para desmarcarla." />
          <div className="tabla-wrap">
            <table className="tabla tabla--admin">
              <thead>
                <tr>
                  <th className="tabla-pos">#</th><th>{ev.modalidad === 'equipos' ? 'Equipo' : 'Participante'}</th>
                  {fases.map((f) => <th key={f.id} className="tabla-num" title={f.nombre}>{String(f.orden).padStart(2, '0')}</th>)}
                  <th className="tabla-num">Tiempo</th>
                </tr>
              </thead>
              <tbody>
                {tabla.map((t) => (
                  <tr key={t.equipo_id}>
                    <td className="tabla-pos mono">{t.fases ? t.posicion : '—'}</td>
                    <td><strong className="tabla-eq">{t.nombre}</strong>{ev.modalidad === 'equipos' && <span className="tabla-miembros">{t.miembros.map((m) => <span key={m.id}>{nombreDe(m)}</span>)}</span>}</td>
                    {fases.map((f) => {
                      const a = t.avances.find((x) => x.fase_id === f.id);
                      return (
                        <td key={f.id} className="tabla-num">
                          <form action={alternarAvance}>
                            <input type="hidden" name="slug" value={ev.slug} />
                            <input type="hidden" name="equipo" value={t.equipo_id!} />
                            <input type="hidden" name="fase" value={f.id} />
                            <input type="hidden" name="hecho" value={a ? '1' : '0'} />
                            <button type="submit" className={`celda${a ? ' is-on' : ''}`} aria-label={`${t.nombre}, ${f.nombre}: ${a ? 'completada, desmarcar' : 'marcar completada'}`}>{a ? hora(a.completada_en) : '+'}</button>
                          </form>
                        </td>
                      );
                    })}
                    <td className="tabla-num mono">{t.fases ? duracion(t.tiempo) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tabla.length > 0 && fases.length > 0 && (
            <ActionForm action={registrarAvance} submit="Registrar" className="card card--glass form">
              <h2 className="form-title">Registrar con hora específica</h2>
              <input type="hidden" name="slug" value={ev.slug} />
              <div className="form-row form-row--3">
                <label className="field"><span>Participante</span><select name="equipo">{tabla.map((t) => <option key={t.equipo_id} value={t.equipo_id!}>{t.nombre}</option>)}</select></label>
                <label className="field"><span>Fase</span><select name="fase">{fases.map((f) => <option key={f.id} value={f.id}>{String(f.orden).padStart(2, '0')} · {f.nombre}</option>)}</select></label>
                <label className="field"><span>Hora (Chihuahua)</span><input name="hora" type="datetime-local" required defaultValue={aInput(ev.inicia_en)} /></label>
              </div>
            </ActionForm>
          )}
        </>
      )}

      {ev.calificacion === 'puntos' && (
        <>
          <SubHead title="Puntos" sub="Captura el puntaje de cada participante. Deja vacío a quien aún no tiene calificación." />
          {tabla.length === 0 ? <p className="muted">Aún no hay inscritos.</p> : (
            <ActionForm action={guardarPuntos} submit="Guardar puntos" className="card card--glass form">
              <input type="hidden" name="slug" value={ev.slug} />
              <div className="puntos-lista">
                {tabla.map((t) => (
                  <label key={t.equipo_id} className="field field--puntos">
                    <span>{t.posicion && t.puntos != null ? `#${t.posicion} · ` : ''}{t.nombre}</span>
                    <input name={`puntos:${t.equipo_id}`} type="number" step="0.01" defaultValue={t.puntos ?? ''} placeholder="—" />
                  </label>
                ))}
              </div>
            </ActionForm>
          )}
        </>
      )}

      {ev.modalidad === 'equipos' && (
        <>
          <SubHead title="Sin equipo" sub={`${sinEquipo?.length ?? 0} ${sinEquipo?.length === 1 ? 'persona pidió' : 'personas pidieron'} que las acomodes en un equipo.`} />
          {!sinEquipo?.length ? <p className="muted">Nadie en la lista.</p> : (
            <div className="asistencia">
              {sinEquipo.map((p) => (
                <form key={p.perfil_id} action={asignarEquipo} className="asistencia-fila">
                  <input type="hidden" name="slug" value={ev.slug} />
                  <input type="hidden" name="evento" value={ev.id} />
                  <input type="hidden" name="perfil" value={p.perfil_id} />
                  <span><strong>{p.perfil?.nombre}</strong> <span className="mono muted">@{p.perfil?.usuario}</span></span>
                  <select name="equipo" className="select-mini" required defaultValue="">
                    <option value="" disabled>Elegir equipo…</option>
                    {tabla.filter((t) => (t.integrantes ?? 0) < ev.equipo_max).map((t) => <option key={t.equipo_id} value={t.equipo_id!}>{t.nombre} ({t.integrantes}/{ev.equipo_max})</option>)}
                  </select>
                  <button className="btn btn--ghost" type="submit">Asignar</button>
                </form>
              ))}
            </div>
          )}
        </>
      )}

      <SubHead title="Asistencia" sub={`${asistentes} de ${personas.length} asistieron. Quien tenga asistencia puede descargar su constancia desde su cuenta.`} />
      {personas.length === 0 ? <p className="muted">Aún no hay inscritos.</p> : (
        <div className="asistencia">
          {personas.map((m) => (
            <form key={m.id} action={alternarAsistencia} className="asistencia-fila">
              <input type="hidden" name="slug" value={ev.slug} />
              <input type="hidden" name="miembro" value={m.id} />
              <input type="hidden" name="asistio" value={m.asistio ? '1' : '0'} />
              <button type="submit" className={`celda celda--asistencia${m.asistio ? ' is-on' : ''}`} aria-pressed={m.asistio}>{m.asistio ? '[X]' : '[ ]'}</button>
              <span><strong>{nombreDe(m)}</strong>{m.perfil && <span className="mono muted"> @{m.perfil.usuario}</span>}{ev.modalidad === 'equipos' && <span className="mono muted"> · {m.equipo}</span>}</span>
              {m.asistio && <a className="text-link" href={`/constancias/${m.id}`} target="_blank" rel="noreferrer">Constancia</a>}
            </form>
          ))}
        </div>
      )}
      <SubHead title="Galería del resumen" sub={`Fotos que aparecen en /eventos/${ev.slug} cuando el evento está Finalizado. La primera es la portada.`} />
      <ActionForm action={subirFotos} submit="Subir fotos" pending="Subiendo…" className="card card--glass form">
        <input type="hidden" name="slug" value={ev.slug} />
        <label className="field"><span>Fotos (JPG, PNG o WebP · máx. 5 MB c/u · hasta 25 MB por envío)</span><input name="fotos" type="file" multiple accept="image/jpeg,image/png,image/webp" /></label>
      </ActionForm>
      {fotos && fotos.length > 0 && (
        <div className="galeria-admin">
          {fotos.map((f) => (
            <form key={f.id} action={editarFoto} className="galeria-admin-foto">
              <input type="hidden" name="slug" value={ev.slug} />
              <input type="hidden" name="foto" value={f.id} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={f.pie ?? ''} />
              <input name="pie" defaultValue={f.pie ?? ''} placeholder="Pie de foto" maxLength={200} />
              <div className="row-actions">
                <button className="btn btn--ghost" type="submit" name="borrar" value="0">Guardar pie</button>
                <button className="link-danger" type="submit" name="borrar" value="1">Borrar</button>
              </div>
            </form>
          ))}
        </div>
      )}

      <SubHead title="Contenido de la página" sub="Historia, puestos, protocolo, preguntas y el resumen (clave &quot;resumen&quot;: título, párrafos, destacados, video) en formato JSON. Vacío = página sencilla. Ejemplo: supabase/contenido/hackmethon-2.json" />
      <ActionForm action={guardarContenido} submit="Guardar contenido" className="card card--glass form">
        <input type="hidden" name="slug" value={ev.slug} />
        <label className="field"><span>JSON</span><textarea name="contenido" className="json" spellCheck={false} defaultValue={ev.contenido ? JSON.stringify(ev.contenido, null, 2) : ''} /></label>
      </ActionForm>
    </PageShell>
  );
}
