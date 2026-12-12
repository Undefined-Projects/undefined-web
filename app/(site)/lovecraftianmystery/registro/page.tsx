import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../lovecraft.css';
import { Abismo } from '@/components/lovecraft/Abismo';
import { Ficha } from '@/components/lovecraft/Ficha';
import { fuentesALM } from '@/components/lovecraft/fuentes';
import { getSesion } from '@/lib/auth';
import { getMiInscripcion, MODALIDADES, tieneDatos, type Evento } from '@/lib/eventos';
import { ALM_RUTA, ALM_SLUG, getALM } from '@/lib/lovecraft';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · A Lovecraftian Mystery',
  description: 'Únete a A Lovecraftian Mystery con tu cuenta de Undefined: búsqueda de ciberseguridad y acertijos durante noviembre de 2027.',
};

const VOLVER = `${ALM_RUTA}/registro`;

/**
 * /lovecraftianmystery/registro — mismo recorrido que /apiwars/registro y /hackmethon/registro:
 *   1. Cuenta de Undefined (y datos personales completos).
 *   2. Mientras el evento está en "Próxima": "el registro abre pronto". Con "Inscripciones" manda al
 *      registro general en /eventos/a-lovecraftian-mystery. Después: "registro cerrado".
 */
export default async function Page() {
  const ev = await getALM();
  const sesion = ev ? await getSesion() : null;
  const [conDatos, mio] = ev && sesion
    ? await Promise.all([tieneDatos(sesion.perfil.id), getMiInscripcion(ev.id, sesion.perfil.id)])
    : [false, null];
  const abiertas = ev?.estado === 'inscripciones';

  return (
    <div className={`alm ${fuentesALM}`}>
      <Abismo fijo={0.42} />
      <section className="alm-sec">
        <div className="alm-wrap alm-reg">
          <div>
            <div className="alm-panel">
              <p className="alm-kick">&gt; registro de investigadores</p>
              <h1>Únete a la búsqueda.</h1>
              <p style={{ marginTop: 16 }}>Con tu cuenta de Undefined entras a la Fase I el 1 de noviembre, apareces en la tabla de posiciones y recibes el material y los talleres del mes. Si quedas entre los 8 mejores, te contactamos para la final presencial.</p>
              <p style={{ margin: 0 }}><Link href={ALM_RUTA}>← Volver al caso</Link></p>
            </div>
            <Ficha sede={ev?.sede ?? null} modalidad={abiertas && ev ? MODALIDADES[ev.modalidad] : null} />
          </div>
          <Panel ev={ev} sesion={!!sesion} conDatos={conDatos} mio={mio} />
        </div>
      </section>
    </div>
  );
}

function Pasos({ paso, children }: { paso: string; children: ReactNode }) {
  return (
    <div className="alm-pasos">
      <div className="alm-ficha-top"><span>Inscripción</span><span>{paso}</span></div>
      {children}
      <p className="alm-nota">Asegúrate de que tu cuenta tenga tus datos completos: si clasificas a la final, así te contactamos.</p>
    </div>
  );
}

function Paso({ n, titulo, apagado, children }: { n: string; titulo: string; apagado?: boolean; children: ReactNode }) {
  return (
    <article className={`alm-paso${apagado ? ' apagado' : ''}`}>
      <span>{n}</span>
      <div><h2>{titulo}</h2>{children}</div>
    </article>
  );
}

function Panel({ ev, sesion, conDatos, mio }: {
  ev: Evento | null; sesion: boolean; conDatos: boolean; mio: Awaited<ReturnType<typeof getMiInscripcion>> | null;
}) {
  const unirse = (
    <Paso n="2" titulo="Únete a la búsqueda" apagado>
      <p>Con tu sesión abierta te inscribes al evento y aceptas la regla de oro: solo se atacan los sistemas del evento. Listo, quedas dentro para el 1 de noviembre.</p>
    </Paso>
  );

  // 1 · Cuenta
  if (!ev || !sesion) {
    return (
      <Pasos paso="Paso 1 de 2">
        <Paso n="1" titulo="Entra con tu cuenta de Undefined">
          <p>La inscripción usa tu cuenta de Undefined, la misma para todos los eventos, que guarda tu historial. Si todavía no tienes una, créala en un minuto y vuelve aquí: te regresamos solos a esta página.</p>
          <div className="alm-acciones">
            <Link className="alm-boton" href={`/registro?next=${VOLVER}`}>Crear cuenta</Link>
            <Link className="alm-boton alm-boton--2" href={`/entrar?next=${VOLVER}`}>Entrar</Link>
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
          <div className="alm-acciones"><Link className="alm-boton" href="/cuenta">Ir a mi cuenta</Link></div>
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
          <p>Tu inscripción está hecha. La primera pista se revela el lunes 1 de noviembre; mientras tanto, revisa el material y los talleres.</p>
          {ev.estado === 'inscripciones' && <div className="alm-acciones"><Link className="alm-boton alm-boton--2" href={`/eventos/${ALM_SLUG}`}>Ver mi inscripción</Link></div>}
        </Paso>
      </Pasos>
    );
  }

  if (ev.estado !== 'inscripciones') {
    const pronto = ev.estado === 'proxima';
    return (
      <Pasos paso={pronto ? 'Paso 2 de 2' : 'Cerrado'}>
        <Paso n="2" titulo={pronto ? 'El registro abre pronto' : 'Registro cerrado'}>
          <p>{pronto ? 'Tu cuenta ya está lista. Cuando abramos las inscripciones podrás unirte a la búsqueda aquí mismo.' : 'Las inscripciones de este evento ya cerraron.'}</p>
        </Paso>
      </Pasos>
    );
  }

  // 2 · Inscripción (flujo general de eventos)
  return (
    <Pasos paso="Paso 2 de 2">
      <Paso n="2" titulo="Únete a la búsqueda">
        <p>Te inscribes al evento y aceptas la regla de oro: solo se atacan los sistemas del evento. Listo, quedas dentro para el 1 de noviembre.</p>
        <div className="alm-acciones"><Link className="alm-boton" href={`/eventos/${ALM_SLUG}`}>Ir a inscribirme</Link></div>
      </Paso>
    </Pasos>
  );
}
