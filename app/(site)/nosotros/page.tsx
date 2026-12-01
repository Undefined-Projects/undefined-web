import type { Metadata } from 'next';
import { getSitio } from '@/lib/content';
import { PageShell } from '@/components/Layout';
import { SectionLink } from '@/components/SectionLink';

export const metadata: Metadata = { title: 'Quiénes somos' };

/**
 * Quiénes somos: bajo construcción por ahora.
 * El contenido sigue en Keystatic (Nosotros y Páginas › bajadaNosotros); para reactivarlo, ver el historial de este archivo.
 */
export default async function Page() {
  const s = await getSitio();
  return (
    <PageShell index={1} bajada="Estamos escribiendo esta sección." ciudad={s.ciudad}>
      <article className="card card--glass construccion">
        <div className="construccion-cinta" aria-hidden="true" />
        <span className="eyebrow">Estado: en obra</span>
        <p className="construccion-titulo">Bajo construcción</p>
        <p>Pronto vas a poder leer aquí quiénes somos, cómo empezó Undefined y qué hacemos. Mientras tanto, conoce al equipo o mira lo que fue el HackMeThon 2.0.</p>
        <div className="construccion-acciones">
          <SectionLink className="btn btn--accent" href="/equipo">Conoce al equipo →</SectionLink>
          <SectionLink className="btn btn--outline-light" href="/eventos/hackmethon-2">HackMeThon 2.0</SectionLink>
        </div>
        <div className="construccion-cinta" aria-hidden="true" />
      </article>
    </PageShell>
  );
}
