import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../hm3.css';
import { FondoAbisal } from '@/components/hm3/FondoAbisal';
import { Digitos } from '@/components/hm3/Digitos';
import { CopiarClave } from '@/components/hm3/CopiarClave';
import { fuentesHM3 } from '@/components/hm3/fuentes';
import { ActionForm } from '@/components/ActionForm';
import { getSesion } from '@/lib/auth';
import { tieneDatos, type Evento } from '@/lib/eventos';
import { getEquiposLista, getHM3, getMiEstado, type EquipoLista } from '@/lib/hm3';
import { leerContenido, type ContenidoEvento } from '@/lib/contenido-evento';
import { fechaCorta } from '@/lib/hora';
import { cancelarInscripcion, dejarEquipo, fundarEquipo, inscribirme, unirmeConClave } from '@/lib/actions/hm3';
import { FormBuscando, type Buscando } from '@/components/BuscoEquipo';
import { publicClient } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · HackMeThon 3: Below Surface',
  description: 'Inscríbete al HackMeThon 3 con tu cuenta de Undefined y únete a un equipo de 3.',
};

const VOLVER = '/hackmethon/registro';

/**
 * /hackmethon/registro — inscripción al HackMeThon 3.
 *   1. Cuenta de Undefined (y datos personales completos).
 *   2. Inscripción individual al evento (acepta la responsiva).
 *   3. Elegir un equipo de la lista y escribir su clave, o fundar uno y compartir la clave.
 */
export default async function Page() {
  const ev = await getHM3();
  const c = leerContenido(ev?.contenido);
  const sesion = ev ? await getSesion() : null;
  const [conDatos, estado, equipos, buscando] = ev && sesion
    ? await Promise.all([
      tieneDatos(sesion.perfil.id), getMiEstado(ev.id, sesion.perfil.id), getEquiposLista(ev),
      publicClient().rpc('buscan_equipo', { p_evento: ev.slug }).then(({ data }) => (data ?? []) as Buscando[]),
    ])
    : [false, null, [] as EquipoLista[], [] as Buscando[]];

  return (
    <div className={`hm3 ${fuentesHM3}`}>
      <FondoAbisal fijo={0.29} />
      <section className="hm3-sec">
        <div className="hm3-wrap hm3-reg">
          <div>
            <p className="hm3-kick">&gt; REGISTRO DE TRIPULACIÓN</p>
            <h2>Arma tu tripulación de tres y regístrala.</h2>
            <p className="hm3-lead">{c?.registro?.texto ?? 'Te inscribes de forma individual con tu cuenta de Undefined. Después eliges tu equipo de la lista y escribes la clave que te compartió su capitán, o fundas un equipo nuevo.'}</p>
            <Ficha ev={ev} />
            <p className="hm3-lead"><Link href="/hackmethon">← Volver a la expedición</Link></p>
          </div>
          <div className="hm3-panel">
            <Panel ev={ev} c={c} sesion={!!sesion} conDatos={conDatos} estado={estado} equipos={equipos} buscando={buscando.filter((b) => b.usuario !== sesion?.perfil.usuario)} />
          </div>
        </div>
      </section>
    </div>
  );
}

function Ficha({ ev }: { ev: Evento | null }) {
  const fecha = ev?.inicia_en ? fechaCorta(ev.inicia_en).toUpperCase() : null;
  return (
    <div className="hm3-caja">
      <div className="hm3-barra"><span><span className="hm3-led" />FICHA</span><span>FOSA 09</span></div>
      <h3>DATOS DEL EVENTO</h3>
      <dl className="hm3-datos">
        <dt>CUÁNDO</dt><dd>{fecha ?? 'SEMANA DE LA CHIHUAHUA TECH WEEK 2027'}</dd>
        <dt>SEDE</dt><dd className={ev?.sede ? undefined : 'tbd'}>{ev?.sede?.toUpperCase() ?? 'POR DEFINIR'}</dd>
        <dt>CUPO</dt><dd className={ev?.cupo ? undefined : 'tbd'}>{ev?.cupo ? `${ev.cupo} EQUIPOS` : 'POR DEFINIR'}</dd>
        <dt>EQUIPO</dt><dd>3 TRIPULANTES, NI MÁS NI MENOS</dd>
      </dl>
      <ul className="hm3-req">
        <li>UNA LAPTOP POR PERSONA (OBLIGATORIO)</li>
        <li>NAVEGADOR GOOGLE CHROME O MOZILLA FIREFOX</li>
        <li>CUENTA DE UNDEFINED CON TUS DATOS COMPLETOS</li>
      </ul>
    </div>
  );
}

function Caja({ paso, titulo, barra, children }: { paso?: string; titulo: string; barra: string; children: ReactNode }) {
  return (
    <div className="hm3-caja">
      <div className="hm3-barra"><span><span className="hm3-led" />{barra}</span><span>SUB-OS V4.09</span></div>
      {paso && <p className="hm3-paso">{paso}</p>}
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

function Panel({ ev, c, sesion, conDatos, estado, equipos, buscando }: {
  ev: Evento | null; c: ContenidoEvento | null; sesion: boolean; conDatos: boolean;
  estado: Awaited<ReturnType<typeof getMiEstado>> | null; equipos: EquipoLista[]; buscando: Buscando[];
}) {
  if (!ev) {
    return <Caja barra="REGISTRO" titulo="EL REGISTRO ABRE PRONTO"><p>Estamos preparando la expedición. Mientras tanto puedes crear tu cuenta de Undefined.</p><div className="hm3-linea" style={{ marginTop: 14 }}><Link className="hm3-boton" href={`/registro?next=${VOLVER}`}>CREAR CUENTA</Link></div></Caja>;
  }
  const abiertas = ev.estado === 'inscripciones';

  // 1 · Cuenta
  if (!sesion) {
    return (
      <Caja paso="PASO 1 DE 3" barra="CUENTA" titulo="ENTRA CON TU CUENTA DE UNDEFINED">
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
      <Caja paso="PASO 1 DE 3" barra="CUENTA" titulo="COMPLETA TUS DATOS PERSONALES">
        <p>Para inscribirte necesitamos tus datos (nombre completo, CURP, teléfono…). Solo los ven los organizadores.</p>
        <div className="hm3-linea" style={{ marginTop: 14 }}><Link className="hm3-boton" href="/cuenta">IR A MI CUENTA</Link></div>
      </Caja>
    );
  }

  // Ya en un equipo
  if (estado?.equipo) {
    const { equipo, codigo, integrantes, capitan } = estado.equipo;
    const faltan = ev.equipo_max - integrantes.length;
    return (
      <Caja paso={faltan > 0 ? 'PASO 3 DE 3' : 'LISTO'} barra="TU SUBMARINO" titulo={equipo.nombre.toUpperCase()}>
        <ul className="hm3-req">
          {integrantes.map((m) => <li key={m.id}>@{m.perfil?.usuario ?? m.nombre}{m.capitan ? ' · CAPITÁN' : ''}</li>)}
        </ul>
        <p style={{ margin: '10px 0' }}>{faltan > 0 ? `${faltan === 1 ? 'Falta 1 tripulante' : `Faltan ${faltan} tripulantes`}: comparte la clave para que se unan desde la lista.` : 'Tripulación completa. ¡Nos vemos en la Fosa 09!'}</p>
        {codigo && faltan > 0 && (
          <div className="hm3-clave">
            <span className="hm3-paso" style={{ margin: 0 }}>CLAVE DEL EQUIPO</span>
            <Digitos texto={codigo} />
            <CopiarClave clave={codigo} />
          </div>
        )}
        {abiertas && (
          <form action={dejarEquipo} className="hm3-linea" style={{ marginTop: 14 }}>
            <input type="hidden" name="equipo" value={equipo.id} />
            <button className="hm3-boton hm3-boton--2" type="submit">SALIR DEL EQUIPO</button>
            <span className="hm3-vacio">{capitan && integrantes.length > 1 ? 'La capitanía pasa a quien siga.' : 'Seguirás inscrito y podrás elegir otro.'}</span>
          </form>
        )}
      </Caja>
    );
  }

  if (!abiertas) {
    return (
      <Caja barra="REGISTRO" titulo={ev.estado === 'proxima' ? 'EL REGISTRO ABRE PRONTO' : 'REGISTRO CERRADO'}>
        <p>{ev.estado === 'proxima' ? 'Tu cuenta ya está lista. Cuando abramos las inscripciones podrás inscribirte y elegir tu equipo aquí mismo.' : 'Las inscripciones de esta edición ya cerraron.'}</p>
      </Caja>
    );
  }

  // 2 · Inscripción individual
  if (!estado?.inscrito) {
    const puntos = c?.registro?.responsiva ?? [];
    return (
      <Caja paso="PASO 2 DE 3" barra="INSCRIPCIÓN" titulo="INSCRÍBETE A LA EXPEDICIÓN">
        <ActionForm action={inscribirme} submit="INSCRIBIRME" pending="TRANSMITIENDO…" className="hm3-form" btn="hm3-boton">
          <p>Primero te inscribes tú. En el siguiente paso eliges tu equipo.</p>
          {puntos.length > 0 && (
            <details className="hm3-responsiva">
              <summary>LEER LA RESPONSIVA</summary>
              <p>Al participar me comprometo a:</p>
              <ul>{puntos.map((p) => <li key={p}>{p}</li>)}</ul>
              {c?.registro?.fotos && <p>{c.registro.fotos}</p>}
            </details>
          )}
          <label className="hm3-check"><input type="checkbox" name="responsiva" required />Leí la responsiva y la acepto, incluida la laptop propia con Chrome o Firefox{c?.registro?.fotos ? ' y el uso de fotos y video del evento' : ''}.</label>
        </ActionForm>
      </Caja>
    );
  }

  // 3 · Elegir equipo con su clave, o fundar uno
  const conLugar = equipos.filter((e) => !e.lleno);
  const llenos = equipos.filter((e) => e.lleno);
  return (
    <>
      <Caja paso="PASO 3 DE 3" barra="EQUIPOS" titulo="ELIGE TU SUBMARINO">
        <p style={{ marginBottom: 12 }}>Busca el equipo de tus compañeros y escribe la clave que te compartió su capitán.</p>
        {equipos.length === 0 ? <p className="hm3-vacio">Todavía no hay equipos. ¡Funda el primero!</p> : (
          <ul className="hm3-equipos">
            {[...conLugar, ...llenos].map((e) => (
              <li key={e.id} className={`hm3-equipo${e.lleno ? ' lleno' : ''}`}>
                <div className="hm3-equipo-cab">
                  <span className="hm3-equipo-nombre">{e.nombre}</span>
                  <span className="hm3-plazas" aria-label={`${e.integrantes.length} de ${ev.equipo_max} lugares ocupados`}>
                    {Array.from({ length: ev.equipo_max }, (_, i) => <i key={i} className={i < e.integrantes.length ? 'ocupada' : undefined} />)}
                  </span>
                </div>
                <div className="hm3-equipo-gente">{e.integrantes.map((u) => `@${u}`).join(' · ')}{e.lleno ? ' · COMPLETO' : ''}</div>
                {!e.lleno && (
                  <details>
                    <summary>▸ UNIRME A ESTE EQUIPO</summary>
                    <ActionForm action={unirmeConClave} submit="ABORDAR" pending="VERIFICANDO…" className="hm3-form" btn="hm3-boton">
                      <input type="hidden" name="equipo" value={e.id} />
                      <label>CLAVE DEL EQUIPO<input type="text" name="clave" required maxLength={12} autoComplete="off" placeholder="ABC123" /></label>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Caja>
      <Caja barra="SIN EQUIPO" titulo="¿NO TIENES TRIPULACIÓN?">
        <p style={{ marginBottom: 12 }}>Anótate en &quot;Busco equipo&quot; de la comunidad para que otras personas sin equipo te encuentren.</p>
        {estado?.busqueda && <FormBuscando evento={ev.slug} mi={estado.busqueda} hm3 />}
        {buscando.length > 0 && (
          <>
            <p className="hm3-paso" style={{ marginTop: 14 }}>TAMBIÉN BUSCAN EQUIPO</p>
            <ul className="hm3-req">
              {buscando.map((b) => <li key={b.usuario}><Link href={`/hackers/${b.usuario}`}>@{b.usuario}</Link>{b.nota ? ` · ${b.nota}` : ''}</li>)}
            </ul>
          </>
        )}
        <p style={{ marginTop: 12 }}><Link href="/comunidad">Ver el tablero en la comunidad →</Link></p>
      </Caja>
      <Caja barra="NUEVO EQUIPO" titulo="O FUNDA TU PROPIO SUBMARINO">
        <ActionForm action={fundarEquipo} submit="FUNDAR EQUIPO" pending="FUNDANDO…" className="hm3-form" btn="hm3-boton">
          <p>Quedas de capitán y recibes una clave para compartir con tus dos tripulantes.</p>
          <label>NOMBRE DEL EQUIPO<input type="text" name="nombre" required minLength={2} maxLength={40} autoComplete="off" /></label>
        </ActionForm>
      </Caja>
      <form action={cancelarInscripcion} className="hm3-linea">
        <button className="hm3-boton hm3-boton--2" type="submit">CANCELAR MI INSCRIPCIÓN</button>
      </form>
    </>
  );
}
