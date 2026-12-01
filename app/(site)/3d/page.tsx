import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { Mundo3D, type Habitante } from '@/components/Mundo3D';
import { getSitio } from '@/lib/content';
import { publicClient } from '@/lib/supabase/public';
import { OBJETOS, RETRATOS } from '@/lib/mundo3d/mapa';

export const metadata: Metadata = {
  title: 'Undefined 3D World',
  description: 'Un faro en medio del océano durante una tormenta: el lobby 3D de Undefined.',
};
export const revalidate = 600;

/** Quienes aparecen en la plaza: perfiles visibles, primero los que tienen avatar. */
async function getHabitantes(): Promise<Habitante[]> {
  const { data } = await publicClient().from('perfiles').select('usuario, avatar').eq('en_mundo', true)
    .order('avatar', { ascending: true, nullsFirst: false }).order('creado_en', { ascending: false }).limit(RETRATOS.length);
  return (data ?? []).map((p) => ({ u: p.usuario, av: p.avatar }));
}

export default async function Page() {
  const [habitantes, s] = await Promise.all([getHabitantes(), getSitio()]);
  return (
    <PageShell index={3} bajada="Estás en la linterna de un faro en medio del océano, en plena tormenta. Mira por los vidrios, recorre el sitio o baja al islote." ciudad={s.ciudad}>
      <Mundo3D comunidad={habitantes} />
      <details className="mundo-lista">
        <summary>¿Prefieres sin 3D? Ver los destinos como lista</summary>
        <ul>
          {OBJETOS.filter((t) => t.href).map((t) => (
            <li key={t.id}>{t.externo ? <a href={t.href} target="_blank" rel="noreferrer">{t.etiqueta} ↗</a> : <Link href={t.href!}>{t.etiqueta}</Link>}</li>
          ))}
        </ul>
      </details>
    </PageShell>
  );
}
