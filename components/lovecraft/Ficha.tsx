import type { ReactNode } from 'react';

const POR_DEFINIR = 'Por definir';

/** Ficha del evento (también la usa el registro). */
export function Ficha({ sede, modalidad, children }: { sede: string | null; modalidad: string | null; children?: ReactNode }) {
  return (
    <div className="alm-ficha">
      <div className="alm-ficha-top"><span>Ficha del evento</span><span>Exp. 1890-1937</span></div>
      <dl>
        <dt>Tipo</dt><dd>Ciberseguridad · estilo CTF</dd>
        <dt>Fase I</dt><dd>Virtual · abierta a todos</dd>
        <dt>Cuándo</dt><dd>Todo noviembre 2027</dd>
        <dt>Primera pista</dt><dd>Lunes 1 de noviembre</dd>
        <dt>Fecha final</dt><dd className="tbd">{POR_DEFINIR}</dd>
        <dt>Clasifican</dt><dd>Los 8 mejores</dd>
        <dt>Fase II</dt><dd>Presencial · final</dd>
        <dt>Sede</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
        <dt>Modalidad</dt><dd className={modalidad ? undefined : 'tbd'}>{modalidad ?? POR_DEFINIR}</dd>
        <dt>Inscripción</dt><dd>Con tu cuenta de Undefined</dd>
        <dt>Nivel</dt><dd>Desde cero</dd>
        <dt>Talleres</dt><dd>Durante noviembre</dd>
        <dt>Premio</dt><dd className="tbd">{POR_DEFINIR}</dd>
      </dl>
      <ul>
        <li>Laptop con navegador e internet</li>
        <li>Una terminal a la mano ayuda (Linux, macOS o WSL)</li>
        <li>Una libreta: vas a necesitarla</li>
        <li>Para la final: estar en Chihuahua</li>
        <li>Una cuenta de Undefined con tus datos completos</li>
      </ul>
      {children}
    </div>
  );
}
