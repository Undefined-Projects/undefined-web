import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { createClient } from '@/lib/supabase/server';
import { nombreDe, type Evento, type getMiInscripcion } from '@/lib/eventos';
import { actualizarEquipo, buscarEquipo, cancelarSinEquipo, crearEquipo, inscribirse, salirEquipo, unirseEquipo } from '@/lib/actions/equipos';
import type { ContenidoEvento } from '@/lib/contenido-evento';

/** Panel de inscripción de un evento: crear equipo, unirse, "sin equipo", individual, constancia. */
export async function enListaSinEquipo(eventoId: string, perfilId: string) {
  const supabase = await createClient();
  const { count } = await supabase.from('sin_equipo').select('perfil_id', { count: 'exact', head: true }).eq('evento_id', eventoId).eq('perfil_id', perfilId);
  return (count ?? 0) > 0;
}

/** Casillas de la responsiva (obligatoria) y del uso de imagen, con el texto del evento si lo tiene. */
function Responsiva({ c }: { c: ContenidoEvento | null }) {
  const puntos = c?.registro?.responsiva;
  return (
    <div className="responsiva">
      {puntos?.length ? (
        <details>
          <summary>Leer la responsiva</summary>
          <p>Al participar me comprometo a:</p>
          <ul>{puntos.map((p) => <li key={p}>{p}</li>)}</ul>
          {c?.registro?.fotos && <p>{c.registro.fotos}</p>}
        </details>
      ) : null}
      <label className="check"><input type="checkbox" name="responsiva" required /><span>Leí la responsiva y la acepto{c?.registro?.fotos ? ', incluido el uso de fotos y video del evento' : ''}.</span></label>
    </div>
  );
}

export function Participacion({ ev, c, sesion, mio, conDatos, lleno, sinEquipo, volver = `/eventos/${ev.slug}` }: {
  ev: Evento; c: ContenidoEvento | null; sesion: boolean; mio: Awaited<ReturnType<typeof getMiInscripcion>>; conDatos: boolean; lleno: boolean; sinEquipo: boolean; volver?: string;
}) {
  const abiertas = ev.estado === 'inscripciones';

  if (!sesion) {
    return (
      <article className="card card--accent value">
        <span className="eyebrow">Participa</span>
        <p>{abiertas ? 'Crea tu cuenta para inscribirte. Es la misma para todos los eventos.' : 'Entra para ver tu participación y tu historial.'}</p>
        <div className="row-actions">
          <Link className="btn btn--dark" href={`/registro?next=${volver}`}>Crear cuenta</Link>
          <Link className="btn btn--outline-dark" href={`/entrar?next=${volver}`}>Entrar</Link>
        </div>
      </article>
    );
  }

  // Ya inscrito
  if (mio) {
    const constancia = mio.asistio && (
      <a className="btn btn--accent" href={`/constancias/${mio.folio}`} target="_blank" rel="noreferrer">Descargar constancia ↓</a>
    );
    if (ev.modalidad === 'individual') {
      return (
        <div className="card card--light value equipo-panel">
          <span className="eyebrow">Tu inscripción</span>
          <strong className="equipo-nombre">{mio.asistio ? 'Asistencia registrada' : 'Estás inscrito'}</strong>
          <p>{mio.asistio ? 'Ya puedes descargar tu constancia.' : ev.calificacion === 'asistencia' ? 'Tu constancia se habilita cuando los organizadores registren tu asistencia.' : 'Te esperamos.'}</p>
          {constancia}
          {abiertas && (
            <form action={salirEquipo}>
              <input type="hidden" name="evento" value={ev.slug} />
              <input type="hidden" name="equipo" value={mio.equipo.id} />
              <button className="link-danger" type="submit">Cancelar inscripción</button>
            </form>
          )}
        </div>
      );
    }
    const { equipo, codigo, integrantes } = mio;
    const faltan = ev.equipo_min - integrantes.length;
    return (
      <div className="card card--light value equipo-panel">
        <span className="eyebrow">Tu equipo</span>
        <strong className="equipo-nombre">{equipo.nombre}</strong>
        <ul className="integrantes">
          {integrantes.map((m) => (
            <li key={m.id}>{nombreDe(m)}{m.perfil && <span className="mono muted"> @{m.perfil.usuario}</span>}{m.capitan && <span className="tag">capitán</span>}</li>
          ))}
        </ul>
        <p className={`mono ${faltan > 0 ? 'warn' : 'muted'}`}>{integrantes.length}/{ev.equipo_max} integrantes{faltan > 0 ? ` · faltan ${faltan} para el mínimo` : ''}</p>
        {abiertas && codigo && integrantes.length < ev.equipo_max && (
          <div className="codigo"><span>Comparte este código para que se unan:</span><code>{codigo}</code></div>
        )}
        {constancia}
        <details className="equipo-editar">
          <summary>Editar equipo</summary>
          <ActionForm action={actualizarEquipo} submit="Guardar" className="form form--flush">
            <input type="hidden" name="evento" value={ev.slug} />
            <input type="hidden" name="equipo" value={equipo.id} />
            <label className="field"><span>Nombre</span><input name="nombre" required minLength={2} maxLength={40} defaultValue={equipo.nombre} /></label>
            <label className="field"><span>Proyecto</span><input name="proyecto" maxLength={120} defaultValue={equipo.proyecto ?? ''} placeholder="¿Qué están construyendo?" /></label>
            <label className="field"><span>Repositorio</span><input name="repo" type="url" defaultValue={equipo.repo ?? ''} placeholder="https://github.com/…" /></label>
          </ActionForm>
        </details>
        {abiertas && (
          <form action={salirEquipo}>
            <input type="hidden" name="evento" value={ev.slug} />
            <input type="hidden" name="equipo" value={equipo.id} />
            <button className="link-danger" type="submit">Salir del equipo</button>
          </form>
        )}
      </div>
    );
  }

  if (sinEquipo) {
    return (
      <div className="card card--light value equipo-panel">
        <span className="eyebrow">Tu registro</span>
        <strong className="equipo-nombre">Buscando equipo</strong>
        <p>Estás en la lista de personas sin equipo. Los organizadores te acomodan en uno y lo verás aquí.</p>
        {ev.estado === 'inscripciones' && (
          <form action={cancelarSinEquipo}><input type="hidden" name="evento" value={ev.slug} /><button className="link-danger" type="submit">Cancelar mi registro</button></form>
        )}
      </div>
    );
  }

  // Sin inscripción
  if (!abiertas) {
    return (
      <article className="card card--glass value">
        <span className="eyebrow">Inscripción</span>
        <p className="muted">{ev.estado === 'proxima' ? 'Las inscripciones abren pronto.' : 'Las inscripciones están cerradas.'}</p>
      </article>
    );
  }
  if (!conDatos) {
    return (
      <article className="card card--accent value">
        <span className="eyebrow">Un paso más</span>
        <p>Para inscribirte necesitamos tus datos personales (solo los ven los organizadores).</p>
        <Link className="btn btn--dark" href="/cuenta#datos">Completar mis datos →</Link>
      </article>
    );
  }
  if (ev.modalidad === 'individual') {
    return (
      <div className="card card--light value equipo-panel">
        <span className="eyebrow">Inscripción</span>
        {lleno ? <p className="warn">Cupo lleno.</p> : (
          <ActionForm action={inscribirse} submit="Inscribirme" pending="Inscribiendo…" className="form form--inline">
            <input type="hidden" name="evento" value={ev.slug} />
            <p>Te inscribes con tu cuenta. {ev.calificacion === 'asistencia' && 'Al asistir podrás descargar tu constancia.'}</p>
            <Responsiva c={c} />
          </ActionForm>
        )}
      </div>
    );
  }
  return (
    <div className="card card--light value equipo-panel">
      <span className="eyebrow">Inscríbete</span>
      <p className="mono muted">Elige una opción. Las tres piden aceptar la responsiva.</p>
      <details className="opcion-registro" open>
        <summary>Crear un equipo</summary>
        {lleno ? <p className="warn">Ya no hay lugares para equipos nuevos. Aún puedes unirte a uno con su código.</p> : (
          <ActionForm action={crearEquipo} submit="Crear equipo" pending="Creando…" className="form form--inline">
            <input type="hidden" name="evento" value={ev.slug} />
            <label className="field"><span>Nombre del equipo</span><input name="nombre" required minLength={2} maxLength={40} placeholder="Nombre del equipo" /></label>
            <Responsiva c={c} />
          </ActionForm>
        )}
      </details>
      <details className="opcion-registro">
        <summary>Ya tengo equipo</summary>
        <ActionForm action={unirseEquipo} submit="Unirme" pending="Uniéndome…" className="form form--inline">
          <input type="hidden" name="evento" value={ev.slug} />
          <label className="field"><span>Código que te pasó quien lo creó</span><input name="codigo" required maxLength={12} placeholder="ABC123" className="upper" autoComplete="off" /></label>
          <Responsiva c={c} />
        </ActionForm>
      </details>
      <details className="opcion-registro">
        <summary>No tengo equipo, agrégame a uno</summary>
        <ActionForm action={buscarEquipo} submit="Agregarme a un equipo" pending="Registrando…" className="form form--inline">
          <input type="hidden" name="evento" value={ev.slug} />
          <p>Te registras solo y los organizadores te acomodan en un equipo de {ev.equipo_min} a {ev.equipo_max} personas.</p>
          <Responsiva c={c} />
        </ActionForm>
      </details>
    </div>
  );
}
