import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, SubHead } from '@/components/Layout';
import { RankingTabla } from '@/components/RankingTabla';
import { ExpedienteEvento } from '@/components/ExpedienteEvento';
import { getEventos, ESTADOS, type Evento } from '@/lib/eventos';
import { getRanking, REGLAS } from '@/lib/puntos';
import { leerContenido } from '@/lib/contenido-evento';
import { fechaCorta } from '@/lib/hora';
import { headHack } from '@/lib/heads';
import { HM2_SLUG, rutaEdicion } from '@/lib/hm3';

export const dynamic = 'force-dynamic';

/** Esta página es del HackMeThon 2 (antes vivía en /hackmethon, que ahora es el HackMeThon 3 · Below Surface). */
const edicion = (ediciones: Evento[]) => ediciones.find((e) => e.slug === HM2_SLUG);

export async function generateMetadata(): Promise<Metadata> {
  const ed = edicion(await getEventos('hackmethon'));
  return { title: ed ? `${ed.nombre} · Registro` : 'HackMeThon', description: leerContenido(ed?.contenido)?.intro ?? 'Nuestro hackathon por fases.' };
}

/**
 * /hackmethon2 — página del HackMeThon 2 (registro mientras estuvo abierto; luego, aviso de cerrado y enlace al resumen).
 * Debajo: todas las ediciones (el HackMeThon 3 enlaza a /hackmethon) y la tabla histórica.
 */
export default async function Page() {
  const [ediciones, ranking] = await Promise.all([getEventos('hackmethon'), getRanking('hackmethon')]);
  const ed = edicion(ediciones);
  const c = leerContenido(ed?.contenido);
  return (
    <PageShell
      head={headHack(ed && ed.estado !== 'finalizada' ? ed.nombre : 'HackMeThon', ed ? `HMT-${String(ed.numero ?? 0).padStart(2, '0')}` : 'HMT')}
      estado={ed?.estado === 'finalizada' ? 'Registro cerrado' : ed ? ESTADOS[ed.estado] : undefined}
      back={{ href: '/eventos', label: 'Eventos' }} next={{ href: '/comunidad', label: 'Comunidad' }}
      bajada={ed?.estado === 'finalizada' ? 'Nuestro hackathon por fases. Cada edición suma a tu historial.' : c?.subtitulo ?? 'Nuestro hackathon por fases. Cada edición suma a tu historial.'}
    >
      {ed && c && ed.estado !== 'finalizada' ? <ExpedienteEvento ev={ed} c={c} volver="/hackmethon2" /> : ed?.estado === 'finalizada' ? (
        <section className="exp">
          <div className="exp-barra"><span className="panel-id">06</span><span className="panel-name">Registro</span><span className="panel-stat">Cerrado</span></div>
          <div className="exp-cuerpo cerrado">
            <p className="cerrado-titulo">Registro cerrado <span className="cursor">█</span></p>
            <p className="exp-lede">{ed.nombre} ya terminó. La siguiente edición se anuncia pronto: síguenos para enterarte primero.</p>
            <div className="row-actions">
              <Link className="btn btn--accent btn--lg" href={`/eventos/${ed.slug}`}>Ver el resumen de {ed.nombre} ▸</Link>
              <a className="btn btn--ghost" href="https://www.instagram.com/undefinedcuu/" target="_blank" rel="noreferrer">Instagram @undefinedcuu ↗</a>
            </div>
          </div>
        </section>
      ) : ed ? (
        <p>La página de registro de {ed.nombre} se publica pronto. <Link className="text-link" href={`/eventos/${ed.slug}`}>Ver el evento ▸</Link></p>
      ) : <p className="muted">Pronto anunciaremos la siguiente edición.</p>}

      <SubHead title="Todas las ediciones" sub="Resultados, fotos y resumen de cada HackMeThon." />
      <div className="grid-ediciones">
        {ediciones.map((e) => (
          <Link key={e.id} href={e.slug === HM2_SLUG ? `/eventos/${e.slug}` : rutaEdicion(e.slug)} className={`card ${e.id === ed?.id ? 'card--accent' : 'card--glass'} edicion-card`}>
            <span className="mono">#{String(e.numero).padStart(2, '0')}</span>
            <strong>{e.nombre}</strong>
            <span className="eyebrow">{ESTADOS[e.estado]}</span>
            <span>{[fechaCorta(e.inicia_en), e.estado === 'finalizada' ? 'Ver resumen ▸' : null].filter(Boolean).join(' · ')}</span>
          </Link>
        ))}
      </div>

      <SubHead title="Tabla histórica HackMeThon"
        sub={`Solo ediciones del HackMeThon: ${REGLAS.participar} por participar, ${REGLAS.fase} por fase completada y ${REGLAS.podio.slice(1).join(' / ')} por podio. El ranking de todos los eventos está en Comunidad.`} />
      <RankingTabla filas={ranking} talleres={false} vacio="Se llenará cuando termine una edición con participantes registrados." />
    </PageShell>
  );
}
