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

export const dynamic = 'force-dynamic';

/** La edición que se muestra para registro: la vigente (inscripciones, en curso o próxima); si no hay, la más reciente. */
function vigente(ediciones: Evento[]) {
  const orden = [...ediciones].sort((a, b) => (b.numero ?? 0) - (a.numero ?? 0));
  return orden.find((e) => e.estado === 'inscripciones' || e.estado === 'en_curso') ?? orden.find((e) => e.estado === 'proxima') ?? orden[0];
}

export async function generateMetadata(): Promise<Metadata> {
  const ed = vigente(await getEventos('hackmethon'));
  return { title: ed ? `${ed.nombre} · Registro` : 'HackMeThon', description: leerContenido(ed?.contenido)?.intro ?? 'Nuestro hackathon por fases.' };
}

/**
 * /hackmethon — página pública de registro de la edición vigente.
 * Debajo: las ediciones (cada una enlaza a su resumen en /eventos/<slug>) y la tabla histórica.
 */
export default async function Page() {
  const [ediciones, ranking] = await Promise.all([getEventos('hackmethon'), getRanking('hackmethon')]);
  const ed = vigente(ediciones);
  const c = leerContenido(ed?.contenido);
  return (
    <PageShell
      head={headHack(ed && ed.estado !== 'finalizada' ? ed.nombre : 'HackMeThon', ed ? `HMT-${String(ed.numero ?? 0).padStart(2, '0')}` : 'HMT')}
      estado={ed?.estado === 'finalizada' ? 'Registro cerrado' : ed ? ESTADOS[ed.estado] : undefined}
      back={{ href: '/eventos', label: 'Eventos' }} next={{ href: '/comunidad', label: 'Comunidad' }}
      bajada={ed?.estado === 'finalizada' ? 'Nuestro hackathon por fases. Cada edición suma a tu historial.' : c?.subtitulo ?? 'Nuestro hackathon por fases. Cada edición suma a tu historial.'}
    >
      {ed && c && ed.estado !== 'finalizada' ? <ExpedienteEvento ev={ed} c={c} volver="/hackmethon" /> : ed?.estado === 'finalizada' ? (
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
          <Link key={e.id} href={`/eventos/${e.slug}`} className={`card ${e.id === ed?.id ? 'card--accent' : 'card--glass'} edicion-card`}>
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
