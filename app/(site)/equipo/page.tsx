import type { Metadata } from 'next';
import { getEquipo, getPaginas, getSitio } from '@/lib/content';
import { PageShell } from '@/components/Layout';
import { Media } from '@/components/Brand';

export const metadata: Metadata = { title: 'Equipo' };

export default async function Page() {
  const [equipo, p, s] = await Promise.all([getEquipo(), getPaginas(), getSitio()]);
  return (
    <PageShell index={6} bajada={p.bajadaEquipo} ciudad={s.ciudad}>
      <div className="grid-4">
        {equipo.map((m, i) => (
          <article key={m.slug} className="card card--glass person">
            <Media src={m.foto} alt={m.nombre} seed={i + 1} label="foto" />
            <div className="person-body">
              <strong>{m.nombre}</strong>{m.rol && <span className="muted">{m.rol}</span>}
              {m.linkedin && (
                <a className="person-red" href={m.linkedin} target="_blank" rel="noreferrer" aria-label={`LinkedIn de ${m.nombre} (se abre en otra pestaña)`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.92 1.3-1.92 2.63V21h-4V9.75Z" /></svg>
                  LinkedIn ↗
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
