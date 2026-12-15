import Link from 'next/link';
import type { ReactNode } from 'react';
import { getSesion } from '@/lib/auth';
import { getMiInscripcion, tieneDatos, type Evento } from '@/lib/eventos';
import { rutaTaller, type TallerHWL } from '@/lib/hwl-talleres';

/**
 * Panel de inscripción de un taller de Hardware Labs — mismo recorrido que los registros de
 * HMB, A Lovecraftian Mystery y APIs Wars:
 *   1. Cuenta de Undefined (y datos personales completos).
 *   2. Mientras el evento está en "Próxima": "el registro abre pronto". Con "Inscripciones" manda al
 *      registro general en /eventos/<slug>. Después: "registro cerrado".
 */
export async function RegistroHWL({ taller, ev }: { taller: TallerHWL; ev: Evento | null }) {
  const sesion = ev ? await getSesion() : null;
  const [conDatos, mio] = ev && sesion
    ? await Promise.all([tieneDatos(sesion.perfil.id), getMiInscripcion(ev.id, sesion.perfil.id)])
    : [false, null];
  const volver = `${rutaTaller(taller)}/registro`;

  const apartar = (
    <Paso n="2" titulo="Aparta tu lugar" apagado>
      <p>Con tu sesión abierta te inscribes al taller. Listo: te avisamos fecha, sede y lo que tienes que llevar.</p>
    </Paso>
  );

  if (!ev || !sesion) {
    return (
      <Pasos paso="Paso 1 de 2">
        <Paso n="1" titulo="Entra con tu cuenta de Undefined">
          <p>La inscripción usa tu cuenta de Undefined, la misma para todos los eventos, que guarda tu historial. Si todavía no tienes una, créala en un minuto y vuelve aquí: te regresamos solos a esta página.</p>
          <div className="hwl-acciones">
            <Link className="hwl-boton" href={`/registro?next=${volver}`}>Crear cuenta</Link>
            <Link className="hwl-boton hwl-boton--2" href={`/entrar?next=${volver}`}>Entrar</Link>
          </div>
        </Paso>
        {apartar}
      </Pasos>
    );
  }
  if (!conDatos) {
    return (
      <Pasos paso="Paso 1 de 2">
        <Paso n="1" titulo="Completa tus datos personales">
          <p>Para inscribirte necesitamos tus datos (nombre completo, CURP, teléfono…). Solo los ven los organizadores.</p>
          <div className="hwl-acciones"><Link className="hwl-boton" href="/cuenta">Ir a mi cuenta</Link></div>
        </Paso>
        {apartar}
      </Pasos>
    );
  }
  if (mio) {
    return (
      <Pasos paso="Listo">
        <Paso n="✓" titulo="Ya tienes tu lugar">
          <p>Tu inscripción está hecha. Te avisaremos la fecha, la sede y lo que tienes que llevar.</p>
          {ev.estado === 'inscripciones' && <div className="hwl-acciones"><Link className="hwl-boton hwl-boton--2" href={`/eventos/${taller.slug}`}>Ver mi inscripción</Link></div>}
        </Paso>
      </Pasos>
    );
  }
  if (ev.estado !== 'inscripciones') {
    const pronto = ev.estado === 'proxima';
    return (
      <Pasos paso={pronto ? 'Paso 2 de 2' : 'Cerrado'}>
        <Paso n="2" titulo={pronto ? 'El registro abre pronto' : 'Registro cerrado'}>
          <p>{pronto ? 'Tu cuenta ya está lista. Cuando abramos las inscripciones podrás apartar tu lugar aquí mismo.' : 'Las inscripciones de este taller ya cerraron.'}</p>
        </Paso>
      </Pasos>
    );
  }
  return (
    <Pasos paso="Paso 2 de 2">
      <Paso n="2" titulo="Aparta tu lugar">
        <p>Te inscribes al taller y listo: te avisamos fecha, sede y lo que tienes que llevar.</p>
        <div className="hwl-acciones"><Link className="hwl-boton" href={`/eventos/${taller.slug}`}>Ir a inscribirme</Link></div>
      </Paso>
    </Pasos>
  );
}

function Pasos({ paso, children }: { paso: string; children: ReactNode }) {
  return (
    <div className="hwl-pasos">
      <div className="hwl-ficha-top"><span>Inscripción</span><span>{paso}</span></div>
      {children}
      <p className="hwl-nota">Asegúrate de que tu cuenta tenga tus datos completos: así te avisamos del taller.</p>
    </div>
  );
}

function Paso({ n, titulo, apagado, children }: { n: string; titulo: string; apagado?: boolean; children: ReactNode }) {
  return (
    <article className={`hwl-paso${apagado ? ' apagado' : ''}`}>
      <span>{n}</span>
      <div><h2>{titulo}</h2>{children}</div>
    </article>
  );
}
