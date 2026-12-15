import Link from 'next/link';
import type { ReactNode } from 'react';
import { Ficha } from '@/components/hwl/Ficha';
import { RegistroHWL } from '@/components/hwl/Registro';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { getTallerHWL, rutaTaller } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

/** Página de registro de un taller de Hardware Labs; cada taller solo le pasa su fondo (quieto). */
export async function PaginaRegistroHWL({ clave, fondo }: { clave: string; fondo: ReactNode }) {
  const { taller, ev } = await getTallerHWL(clave);
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;

  return (
    <div className={`hwl ${fuentesHWL}`}>
      {fondo}
      <section className="hwl-sec">
        <div className="hwl-wrap hwl-reg">
          <div>
            <div className="hwl-panel">
              <p className="hwl-kick">&gt; Hardware Labs · {taller.numero ? `Taller ${taller.numero}` : taller.serie}</p>
              <h1>Aparta tu lugar.</h1>
              <p style={{ marginTop: 16 }}>Con tu cuenta de Undefined quedas inscrito a <b>{taller.nombre}</b> y te avisamos la fecha, la sede y lo que tienes que llevar.</p>
              <p style={{ margin: 0 }}><Link href={rutaTaller(taller)}>← Volver al taller</Link></p>
            </div>
            <Ficha
              codigo={`HWL-${taller.numero ?? 'MO'}`}
              filas={[['Taller', taller.nombre], ['Fecha', fechas], ['Sede', ev?.sede ?? null], ['Nivel', 'Desde cero']]}
              lista={['Laptop con Windows, macOS o Linux', 'Una cuenta de Undefined con tus datos completos']}
            />
          </div>
          <RegistroHWL taller={taller} ev={ev} />
        </div>
      </section>
    </div>
  );
}
