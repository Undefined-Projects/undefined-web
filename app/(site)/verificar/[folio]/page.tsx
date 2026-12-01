import type { Metadata } from 'next';
import { PageShell } from '@/components/Layout';
import { publicClient } from '@/lib/supabase/public';
import { TIPOS } from '@/lib/eventos';
import { fechaCorta } from '@/lib/hora';
import { headHack } from '@/lib/heads';

export const metadata: Metadata = { title: 'Verificar constancia', robots: { index: false } };

/** Verificación pública: confirma que la constancia existe (nombre, evento y fecha; nada más). */
export default async function Page({ params }: { params: Promise<{ folio: string }> }) {
  const { folio } = await params;
  const valido = /^[0-9a-f-]{36}$/.test(folio);
  const { data } = valido ? await publicClient().rpc('verificar_constancia', { p_folio: folio }) : { data: null };
  const c = data?.[0];
  return (
    <PageShell head={headHack('Verificar constancia', 'VRF')} estado={`Folio ${folio.slice(0, 8).toUpperCase()}`}>
      {c ? (
        <article className="card card--light value verificacion">
          <span className="eyebrow">» Constancia válida</span>
          <strong className="equipo-nombre">{c.nombre}</strong>
          <div className="kv"><span className="kv-k">Evento</span><span>{c.evento} · {TIPOS[c.tipo]}</span></div>
          <div className="kv"><span className="kv-k">Fecha</span><span>{fechaCorta(c.fecha)}</span></div>
        </article>
      ) : (
        <article className="card card--glass value">
          <span className="eyebrow">» Sin resultados</span>
          <p className="warn">No encontramos una constancia con ese folio.</p>
        </article>
      )}
    </PageShell>
  );
}
