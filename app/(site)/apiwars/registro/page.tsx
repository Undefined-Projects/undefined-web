import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../../hackmethon/hm3.css';
import '../apiwars.css';
import { MundoMinero } from '@/components/apiwars/MundoMinero';
import { fuentesHM3 } from '@/components/hm3/fuentes';
import { getSesion } from '@/lib/auth';
import { getMiInscripcion, tieneDatos, type Evento } from '@/lib/eventos';
import { APW_SLUG, getAPW } from '@/lib/apiwars';
import { fechaCorta } from '@/lib/hora';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · Minecraft APIs Wars',
  description: 'Regístrate a Minecraft APIs Wars con tu cuenta de Undefined: taller de AWS y APIs y, acto seguido, el concurso por equipos.',
};

const VOLVER = '/apiwars/registro';
const POR_DEFINIR = 'POR DEFINIR';

/**
 * /apiwars/registro — registro de Minecraft APIs Wars (mismo recorrido que /hackmethon/registro):
 *   1. Cuenta de Undefined (y datos personales completos).
 *   2. Mientras el evento está en "Próxima": "el registro abre pronto". Con "Inscripciones" manda al
 *      registro general por equipos en /eventos/minecraft-apis-wars. Después: "registro cerrado".
 */
export default async function Page() {
  const ev = await getAPW();
  const sesion = ev ? await getSesion() : null;
  const [conDatos, mio] = ev && sesion
    ? await Promise.all([tieneDatos(sesion.perfil.id), getMiInscripcion(ev.id, sesion.perfil.id)])
    : [false, null];

  return (
    <div className={`hm3 apw ${fuentesHM3}`}>
      <MundoMinero fijo={0.42} />
      <section className="hm3-sec">
        <div className="hm3-wrap hm3-reg">
          <div>
            <p className="hm3-kick">&gt; SOLICITUD DE API KEY</p>
            <h2>Arma tu equipo y pide tu llave.</h2>
            <p className="hm3-lead">Te registras con tu cuenta de Undefined, la misma para todos los eventos. No necesitas saber programar: en el taller aprendes a montar tu servidor y a mandar peticiones.</p>
            <Ficha ev={ev} />
            <p className="hm3-lead"><Link href="/apiwars">← Volver a APIs Wars</Link></p>
          </div>
          <div className="hm3-panel">
            <Panel ev={ev} sesion={!!sesion} conDatos={conDatos} mio={mio} />
          </div>
        </div>
      </section>
    </div>
  );
}

function Ficha({ ev }: { ev: Evento | null }) {
  const fecha = ev?.inicia_en ? fechaCorta(ev.inicia_en).toUpperCase() : null;
  const abiertas = ev?.estado === 'inscripciones';
  const equipo = abiertas && ev ? (ev.equipo_min === ev.equipo_max ? `${ev.equipo_max} PERSONAS` : `DE ${ev.equipo_min} A ${ev.equipo_max} PERSONAS`) : null;
  return (
    <div className="hm3-caja apw-hud">
      <div className="hm3-barra"><span><span className="hm3-led" />FICHA</span><span>APIs WARS</span></div>
      <h3>DATOS DEL EVENTO</h3>
      <dl className="hm3-datos">
        <dt>CUÁNDO</dt><dd>{fecha ?? 'MARZO 2027 · DÍA POR CONFIRMAR'}</dd>
        <dt>FORMATO</dt><dd>TALLER Y, ACTO SEGUIDO, CONCURSO</dd>
        <dt>SEDE</dt><dd className={ev?.sede ? undefined : 'tbd'}>{ev?.sede?.toUpperCase() ?? POR_DEFINIR}</dd>
        <dt>EQUIPO</dt><dd className={equipo ? undefined : 'tbd'}>{equipo ?? POR_DEFINIR}</dd>
        <dt>CUPO</dt><dd className={ev?.cupo ? undefined : 'tbd'}>{ev?.cupo ? `${ev.cupo} EQUIPOS` : POR_DEFINIR}</dd>
        <dt>PREMIO</dt><dd className="tbd">{POR_DEFINIR}</dd>
      </dl>
      <ul className="hm3-req">
        <li>UNA LAPTOP POR EQUIPO COMO MÍNIMO</li>
        <li>POSTMAN INSTALADO O UN NAVEGADOR</li>
        <li>CUENTA DE UNDEFINED CON TUS DATOS COMPLETOS</li>
      </ul>
    </div>
  );
}

function Caja({ paso, titulo, barra, children }: { paso?: string; titulo: string; barra: string; children: ReactNode }) {
  return (
    <div className="hm3-caja apw-hud">
      <div className="hm3-barra"><span><span className="hm3-led" />{barra}</span><span>UNDEF-OS V1.0</span></div>
      {paso && <p className="hm3-paso">{paso}</p>}
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

function Panel({ ev, sesion, conDatos, mio }: {
  ev: Evento | null; sesion: boolean; conDatos: boolean; mio: Awaited<ReturnType<typeof getMiInscripcion>> | null;
}) {
  if (!ev) {
    return <Caja barra="REGISTRO" titulo="EL REGISTRO ABRE PRONTO"><p>Estamos preparando el servidor. Mientras tanto puedes crear tu cuenta de Undefined.</p><div className="hm3-linea" style={{ marginTop: 14 }}><Link className="hm3-boton" href={`/registro?next=${VOLVER}`}>CREAR CUENTA</Link></div></Caja>;
  }
  const abiertas = ev.estado === 'inscripciones';

  // 1 · Cuenta
  if (!sesion) {
    return (
      <Caja paso="PASO 1 DE 2" barra="CUENTA" titulo="ENTRA CON TU CUENTA DE UNDEFINED">
        <p>El registro es con tu cuenta de Undefined: es la misma para todos los eventos y guarda tu historial. Si no tienes, créala en un minuto y vuelves aquí.</p>
        <div className="hm3-acciones" style={{ marginTop: 14 }}>
          <Link className="hm3-boton" href={`/registro?next=${VOLVER}`}>CREAR CUENTA</Link>
          <Link className="hm3-boton hm3-boton--2" href={`/entrar?next=${VOLVER}`}>ENTRAR</Link>
        </div>
      </Caja>
    );
  }
  if (!conDatos) {
    return (
      <Caja paso="PASO 1 DE 2" barra="CUENTA" titulo="COMPLETA TUS DATOS PERSONALES">
        <p>Para inscribirte necesitamos tus datos (nombre completo, CURP, teléfono…). Solo los ven los organizadores.</p>
        <div className="hm3-linea" style={{ marginTop: 14 }}><Link className="hm3-boton" href="/cuenta">IR A MI CUENTA</Link></div>
      </Caja>
    );
  }

  // Ya en un equipo
  if (mio) {
    return (
      <Caja paso="LISTO" barra="TU EQUIPO" titulo={mio.equipo.nombre.toUpperCase()}>
        <ul className="hm3-req">
          {mio.integrantes.map((m) => <li key={m.id}>@{m.perfil?.usuario ?? m.nombre}{m.capitan ? ' · CAPITÁN' : ''}</li>)}
        </ul>
        <p style={{ margin: '10px 0' }}>Ya estás inscrito. Al cerrar el taller tu equipo recibe su bot y su API key.</p>
        {abiertas && <div className="hm3-linea"><Link className="hm3-boton hm3-boton--2" href={`/eventos/${APW_SLUG}`}>ADMINISTRAR MI EQUIPO</Link></div>}
      </Caja>
    );
  }

  if (!abiertas) {
    return (
      <Caja barra="REGISTRO" titulo={ev.estado === 'proxima' ? 'EL REGISTRO ABRE PRONTO' : 'REGISTRO CERRADO'}>
        <p>{ev.estado === 'proxima' ? 'Tu cuenta ya está lista. Cuando abramos las inscripciones podrás inscribirte y armar tu equipo aquí mismo.' : 'Las inscripciones de este evento ya cerraron.'}</p>
      </Caja>
    );
  }

  // 2 · Inscripción por equipos (flujo general de eventos)
  return (
    <Caja paso="PASO 2 DE 2" barra="INSCRIPCIÓN" titulo="INSCRIBE A TU EQUIPO">
      <p>Funda tu equipo o únete al de tus compañeros con su clave. Cada equipo controla un bot en el concurso.</p>
      <div className="hm3-linea" style={{ marginTop: 14 }}><Link className="hm3-boton" href={`/eventos/${APW_SLUG}`}>IR A INSCRIBIRME</Link></div>
    </Caja>
  );
}
