import type { ReactNode } from 'react';

const POR_DEFINIR = 'Por definir';

/** Ficha del evento (también la usa el registro). Lo que todavía no se decide dice "por definir". */
export function Ficha({ sede, modalidad, fechas, children }: { sede: string | null; modalidad: string | null; fechas: string | null; children?: ReactNode }) {
  return (
    <div className="hmb-ficha">
      <div className="hmb-ficha-top"><span>Orden de trabajo</span><span>HMB-01</span></div>
      <dl>
        <dt>Tipo</dt><dd>Talleres de ciberseguridad</dd>
        <dt>Sesiones</dt><dd>3 talleres + mini concurso</dd>
        <dt>Fechas</dt><dd className={fechas ? undefined : 'tbd'}>{fechas ?? POR_DEFINIR}</dd>
        <dt>Sede</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
        <dt>Concurso</dt><dd className={modalidad ? undefined : 'tbd'}>{modalidad ?? POR_DEFINIR}</dd>
        <dt>Nivel</dt><dd>Desde cero</dd>
        <dt>Inscripción</dt><dd>Con tu cuenta de Undefined</dd>
        <dt>Premio</dt><dd className="tbd">{POR_DEFINIR}</dd>
      </dl>
      <ul>
        <li>Laptop con navegador e internet</li>
        <li>Una terminal ayuda (Linux, macOS o WSL), pero no es obligatoria</li>
        <li>Ganas de pensar como atacante para defender como dueño</li>
        <li>Una cuenta de Undefined con tus datos completos</li>
      </ul>
      {children}
    </div>
  );
}
