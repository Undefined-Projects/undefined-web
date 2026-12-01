import Link from 'next/link';
import { SubHead } from './Layout';
import { Media } from './Brand';
import { TablaPosiciones } from './TablaPosiciones';
import { MonitorVital } from './MonitorVital';
import { Participacion, enListaSinEquipo } from './Participacion';
import { Diseccion, Historia, IndiceEvento, Preguntas, Protocolo, Quirofano, Roles } from './EventoContenido';
import { getSesion } from '@/lib/auth';
import { ESTADOS, contarInscritos, getFases, getMiInscripcion, getTabla, tieneDatos, type Evento } from '@/lib/eventos';
import type { ContenidoEvento } from '@/lib/contenido-evento';

/**
 * Página pública de registro de una edición: el expediente completo (historia, sistemas, puestos,
 * quirófano, protocolo, preguntas) con el registro en el panel 06. La usa /hackmethon.
 */
export async function ExpedienteEvento({ ev, c, volver }: { ev: Evento; c: ContenidoEvento; volver: string }) {
  const sesion = await getSesion();
  const [fases, tabla, mio, conDatos, inscritos, sinEquipo] = await Promise.all([
    getFases(ev.id), getTabla(ev.id),
    sesion ? getMiInscripcion(ev.id, sesion.perfil.id) : null,
    sesion ? tieneDatos(sesion.perfil.id) : false,
    contarInscritos(ev.id),
    sesion ? enListaSinEquipo(ev.id, sesion.perfil.id) : false,
  ]);
  const ocupados = ev.modalidad === 'equipos' ? inscritos.equipos : inscritos.personas;
  const unidad = ev.modalidad === 'equipos' ? 'equipos' : 'personas';
  const lleno = ev.cupo != null && ocupados >= ev.cupo;
  return (
    <>
      <IndiceEvento c={c} hayFases={fases.length > 0} />
      <div className="evento-portada">
        <div className="evento-portada-texto">
          {c.monitor && <p className="mono muted">{c.monitor}</p>}
          {c.paciente_linea && <p className="mono muted">{c.paciente_linea}</p>}
          {c.lema && <blockquote className="evento-lema">“{c.lema}”</blockquote>}
          {c.intro && <p className="evento-intro">{c.intro}</p>}
          <dl className="exp-datos">
            {(c.datos ?? []).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            {ev.sede && <div><dt>Sede</dt><dd>{ev.sede}</dd></div>}
            <div><dt>Inscritos</dt><dd>{ocupados}{ev.cupo ? ` de ${ev.cupo}` : ''} {unidad}</dd></div>
          </dl>
          <div className="row-actions">
            <a className="btn btn--accent btn--lg" href="#registro">{mio || sinEquipo ? 'Ver mi registro ▸' : ev.estado === 'inscripciones' ? 'Registrarme · gratis ▸' : 'Registro ▸'}</a>
            <a className="btn btn--ghost" href="#fases">Ver los sistemas</a>
            {ev.estado === 'finalizada' && <Link className="btn btn--ghost" href={`/eventos/${ev.slug}`}>Ver el resumen ▸</Link>}
          </div>
        </div>
        <MonitorVital inicio={ev.inicia_en} fin={ev.termina_en} titulo={`Paciente ${ev.numero ?? ''}.0 · ECG`} />
      </div>
      {ev.imagen && <Media src={ev.imagen} alt={ev.nombre} className="evento-imagen" />}
      <Historia c={c} />
      <Diseccion c={c} fases={fases} />
      <Roles c={c} />
      <Quirofano c={c} />
      <Protocolo c={c} />
      <section id="registro" className="exp">
        <div className="exp-barra"><span className="panel-id">06</span><span className="panel-name">Registro · Consentimiento informado</span><span className="panel-stat">{ESTADOS[ev.estado]}</span></div>
        <div className="exp-cuerpo">
          <h2 className="exp-titulo">Regístrate</h2>
          {c.registro?.texto && <p className="exp-lede">{c.registro.texto}</p>}
          {c.registro?.ayuda && <p className="registro-ayuda">¿Algún problema o duda con el registro? <a href={c.registro.ayuda[1]} target="_blank" rel="noreferrer">{c.registro.ayuda[0]} ▸</a></p>}
          <div className="registro-grid">
            <Participacion ev={ev} c={c} sesion={!!sesion} mio={mio} conDatos={conDatos} lleno={lleno} sinEquipo={sinEquipo} volver={volver} />
          </div>
        </div>
      </section>
      {ev.estado === 'en_curso' && (
        <>
          <SubHead title="Tabla de posiciones" sub="Se actualiza conforme avanzan los equipos." />
          <TablaPosiciones evento={ev} filas={tabla} fases={fases} resaltar={mio?.equipo.id} />
        </>
      )}
      <Preguntas c={c} />
      {(c.cierre || c.organizan) && (
        <footer className="evento-cierre">
          {c.cierre && <p>{c.cierre}</p>}
          {c.organizan && <p className="mono muted">{c.organizan}</p>}
          <p className="mono muted"><Link href="/contacto">Contacto ▸ Escríbenos</Link> · <a href="https://www.instagram.com/undefinedcuu/" target="_blank" rel="noreferrer">Instagram ▸ @undefinedcuu</a> · <Link href="/privacidad">Aviso de privacidad</Link></p>
        </footer>
      )}
    </>
  );
}
