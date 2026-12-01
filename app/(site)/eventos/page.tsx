// Se regenera sola cuando un organizador cambia un evento (revalidatePath) y, de respaldo, cada hora.
export const revalidate = 3600;

import type { Metadata } from 'next';
import Link from 'next/link';
import { getPaginas, getSitio } from '@/lib/content';
import { getAgenda, TIPOS_PLURAL, type TipoEvento } from '@/lib/eventos';
import { Cta, PageShell, SubHead } from '@/components/Layout';
import { EventoFila } from '@/components/EventoFila';
import { Media } from '@/components/Brand';
import { mesAnio } from '@/lib/format';
import { diaLocal } from '@/lib/hora';

export const metadata: Metadata = { title: 'Nuestros eventos' };

const SERIES: { tipo: TipoEvento; href: string; texto: string }[] = [
  { tipo: 'hackmethon', href: '/hackmethon', texto: 'Nuestro hackathon por fases. Cada edición suma a tu historial.' },
  { tipo: 'concurso', href: '/eventos#pasados', texto: 'Retos cortos, individuales o en equipo, con tabla de resultados.' },
  { tipo: 'taller', href: '/eventos#pasados', texto: 'Aprende algo concreto en una sesión. Con constancia de asistencia.' },
];

export default async function Page() {
  const [{ proximos, pasados }, p, s] = await Promise.all([getAgenda(), getPaginas(), getSitio()]);
  const top = proximos.slice(0, 4);
  const resto = proximos.slice(4);
  const cuenta = (t: TipoEvento) => [...proximos, ...pasados].filter((e) => e.tipo === t).length;
  return (
    <PageShell index={4} bajada={p.bajadaEventos} ciudad={s.ciudad}>
      <div className="grid-events">
        <article className="card card--light upcoming">
          <span className="eyebrow">Próximos</span>
          {top.length === 0 && <p className="muted">Pronto anunciaremos nuevas fechas.</p>}
          {top.map((e) => <EventoFila key={e.id} e={e} />)}
        </article>
        <article className="card card--glass past">
          <span className="eyebrow">Series</span>
          <div className="series">
            {SERIES.map((x) => (
              <Link key={x.tipo} href={x.href} className={`serie serie--${x.tipo}`}>
                <strong>{TIPOS_PLURAL[x.tipo]}</strong>
                <span>{x.texto}</span>
                <span className="mono">{cuenta(x.tipo)} {cuenta(x.tipo) === 1 ? 'evento' : 'eventos'}</span>
              </Link>
            ))}
          </div>
        </article>
      </div>

      {resto.length > 0 && (
        <>
          <SubHead title="Calendario completo" sub="Todas las fechas confirmadas." />
          <div className="grid-2 grid-2--tight">{resto.map((e) => <EventoFila key={e.id} e={e} compacto />)}</div>
        </>
      )}

      {pasados.length > 0 && (
        <>
          <span id="pasados" />
          <SubHead title="Eventos pasados" sub="Resultados, participantes y fotos de cada evento." />
          <div className="grid-4">
            {pasados.map((e, i) => (
              <Link key={e.id} href={`/eventos/${e.slug}`} className="photo photo--tall">
                <Media src={e.imagen} alt={e.nombre} seed={i + 4} label="foto" />
                <div className="photo-cap"><strong>{e.nombre}</strong><span className="mono muted">{mesAnio(diaLocal(e.inicia_en))}</span></div>
              </Link>
            ))}
          </div>
        </>
      )}

      {p.formatos.length > 0 && (
        <>
          <SubHead title="Formatos" sub="Los tipos de encuentro que organizamos." />
          <div className="grid-4">
            {p.formatos.map((f, i) => <div key={i} className="card card--glass value"><strong>{f.nombre}</strong><span>{f.descripcion}</span></div>)}
          </div>
        </>
      )}
      <Cta text="¿Quieres organizar un evento con nosotros?" />
    </PageShell>
  );
}
