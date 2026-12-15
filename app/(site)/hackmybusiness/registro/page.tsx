import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../hmb.css';
import { Calle } from '@/components/hmb/Calle';
import { Ficha } from '@/components/hmb/Ficha';
import { fuentesHMB } from '@/components/hmb/fuentes';
import { getSesion } from '@/lib/auth';
import { getMiInscripcion, MODALIDADES, tieneDatos, type Evento } from '@/lib/eventos';
import { HMB_RUTA, HMB_SLUG, getHMB } from '@/lib/hmb';
import { fechaCorta } from '@/lib/hora';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · Hack My Business',
  description: 'Inscríbete a Hack My Business con tu cuenta de Undefined: 3 talleres de ciberseguridad y un mini concurso.',
};

const VOLVER = `${HMB_RUTA}/registro`;

/**
 * /hackmybusiness/registro — mismo recorrido que el registro de A Lovecraftian Mystery y de APIs Wars:
 *   1. Cuenta de Undefined (y datos personales completos).
 *   2. Mientras el evento está en "Próxima": "el registro abre pronto". Con "Inscripciones" manda al
 *      registro general en /eventos/hack-my-business. Después: "registro cerrado".
 */
export default async function Page() {
  const ev = await getHMB();
  const sesion = ev ? await getSesion() : null;
  const [conDatos, mio] = ev && sesion
    ? await Promise.all([tieneDatos(sesion.perfil.id), getMiInscripcion(ev.id, sesion.perfil.id)])
    : [false, null];
  const abiertas = ev?.estado === 'inscripciones';

  return (
    <div className={`hmb ${fuentesHMB}`}>
      <Calle fijo={0.5} />
      <section className="hmb-sec">
        <div className="hmb-wrap hmb-reg">
          <div>
            <div className="hmb-panel">
              <p className="hmb-kick">&gt; registro de auditores</p>
              <h1>Firma la orden de trabajo.</h1>
              <p style={{ marginTop: 16 }}>Con tu cuenta de Undefined quedas inscrito a los 3 talleres y al mini concurso, recibes los avisos de cada sesión y apareces en el marcador del cierre.</p>
              <p style={{ margin: 0 }}><Link href={HMB_RUTA}>← Volver a Hack My Business</Link></p>
            </div>
            <Ficha sede={ev?.sede ?? null} modalidad={abiertas && ev ? MODALIDADES[ev.modalidad] : null}
              fechas={ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null} />
          </div>
          <Panel ev={ev} sesion={!!sesion} conDatos={conDatos} mio={mio} />
        </div>
      </section>
    </div>
  );
}

function Pasos({ paso, children }: { paso: string; children: ReactNode }) {
  return (
    <div className="hmb-pasos">
      <div className="hmb-ficha-top"><span>Inscripción</span><span>{paso}</span></div>
      {children}
      <p className="hmb-nota">Asegúrate de que tu cuenta tenga tus datos completos: así te avisamos de cada taller.</p>
    </div>
  );
}

function Paso({ n, titulo, apagado, children }: { n: string; titulo: string; apagado?: boolean; children: ReactNode }) {
  return (
    <article className={`hmb-paso${apagado ? ' apagado' : ''}`}>
      <span>{n}</span>
      <div><h2>{titulo}</h2>{children}</div>
    </article>
  );
}

function Panel({ ev, sesion, conDatos, mio }: {
  ev: Evento | null; sesion: boolean; conDatos: boolean; mio: Awaited<ReturnType<typeof getMiInscripcion>> | null;
}) {
  const unirse = (
    <Paso n="2" titulo="Inscríbete a los talleres" apagado>
      <p>Con tu sesión abierta te inscribes al evento y aceptas la regla de oro: solo se atacan los sistemas del evento. Listo, quedas dentro de los 3 talleres y el mini concurso.</p>
    </Paso>
  );

  // 1 · Cuenta
  if (!ev || !sesion) {
    return (
      <Pasos paso="Paso 1 de 2">
        <Paso n="1" titulo="Entra con tu cuenta de Undefined">
          <p>La inscripción usa tu cuenta de Undefined, la misma para todos los eventos, que guarda tu historial. Si todavía no tienes una, créala en un minuto y vuelve aquí: te regresamos solos a esta página.</p>
          <div className="hmb-acciones">
            <Link className="hmb-boton" href={`/registro?next=${VOLVER}`}>Crear cuenta</Link>
            <Link className="hmb-boton hmb-boton--2" href={`/entrar?next=${VOLVER}`}>Entrar</Link>
          </div>
        </Paso>
        {unirse}
      </Pasos>
    );
  }
  if (!conDatos) {
    return (
      <Pasos paso="Paso 1 de 2">
        <Paso n="1" titulo="Completa tus datos personales">
          <p>Para inscribirte necesitamos tus datos (nombre completo, CURP, teléfono…). Solo los ven los organizadores.</p>
          <div className="hmb-acciones"><Link className="hmb-boton" href="/cuenta">Ir a mi cuenta</Link></div>
        </Paso>
        {unirse}
      </Pasos>
    );
  }

  // Ya inscrito
  if (mio) {
    return (
      <Pasos paso="Listo">
        <Paso n="✓" titulo="Ya estás dentro">
          <p>Tu inscripción está hecha. Te avisaremos con las fechas y la sede de cada taller.</p>
          {ev.estado === 'inscripciones' && <div className="hmb-acciones"><Link className="hmb-boton hmb-boton--2" href={`/eventos/${HMB_SLUG}`}>Ver mi inscripción</Link></div>}
        </Paso>
      </Pasos>
    );
  }

  if (ev.estado !== 'inscripciones') {
    const pronto = ev.estado === 'proxima';
    return (
      <Pasos paso={pronto ? 'Paso 2 de 2' : 'Cerrado'}>
        <Paso n="2" titulo={pronto ? 'El registro abre pronto' : 'Registro cerrado'}>
          <p>{pronto ? 'Tu cuenta ya está lista. Cuando abramos las inscripciones podrás apartar tu lugar aquí mismo.' : 'Las inscripciones de este evento ya cerraron.'}</p>
        </Paso>
      </Pasos>
    );
  }

  // 2 · Inscripción (flujo general de eventos)
  return (
    <Pasos paso="Paso 2 de 2">
      <Paso n="2" titulo="Inscríbete a los talleres">
        <p>Te inscribes al evento y aceptas la regla de oro: solo se atacan los sistemas del evento. Listo, quedas dentro de los 3 talleres y el mini concurso.</p>
        <div className="hmb-acciones"><Link className="hmb-boton" href={`/eventos/${HMB_SLUG}`}>Ir a inscribirme</Link></div>
      </Paso>
    </Pasos>
  );
}
