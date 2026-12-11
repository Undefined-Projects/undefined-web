import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { Mundo3D, type CasaMundo, type Habitante } from '@/components/Mundo3D';
import type { EquipoHM } from '@/lib/mundo3d/isla-hm';
import { getSitio } from '@/lib/content';
import { publicClient } from '@/lib/supabase/public';
import { OBJETOS, RETRATOS } from '@/lib/mundo3d/mapa';
import { getLogrosBarrio } from '@/lib/barrio';

export const metadata: Metadata = {
  title: 'Undefined 3D World',
  description: 'Un faro en medio del océano durante una tormenta: el lobby 3D de Undefined.',
};
export const revalidate = 600;

/** Retratos de la planta baja del faro: perfiles visibles, primero los que tienen avatar. */
async function getHabitantes(): Promise<Habitante[]> {
  const { data } = await publicClient().from('perfiles').select('usuario, avatar').eq('en_mundo', true)
    .order('avatar', { ascending: true, nullsFirst: false }).order('creado_en', { ascending: false }).limit(RETRATOS.length);
  return (data ?? []).map((p) => ({ u: p.usuario, av: p.avatar }));
}

/** Equipos del HackMeThon 2.0 con su logo (podio, menciones y el muro de la isla). */
async function getEquiposHM(): Promise<EquipoHM[]> {
  const db = publicClient();
  const { data: ev } = await db.from('eventos').select('id').eq('slug', 'hackmethon-2').maybeSingle();
  if (!ev) return [];
  const { data } = await db.from('equipos').select('nombre, logo').eq('evento_id', ev.id).order('nombre');
  return (data ?? []).map((e) => ({ nombre: e.nombre, logo: e.logo }));
}

/** Casitas del Barrio (solo de quienes eligieron aparecer en el mundo). */
async function getCasas(): Promise<CasaMundo[]> {
  const [{ data }, { conTrofeo }] = await Promise.all([
    publicClient().from('casas').select('perfil_id, parcela, diseno, perfiles!inner(usuario, avatar, en_mundo)').eq('perfiles.en_mundo', true),
    getLogrosBarrio(),
  ]);
  return (data ?? []).map((c) => ({ u: c.perfiles.usuario, av: c.perfiles.avatar, parcela: c.parcela, d: c.diseno, premio: conTrofeo.has(c.perfil_id) }));
}

export default async function Page() {
  const [habitantes, s, equiposHM, casas] = await Promise.all([getHabitantes(), getSitio(), getEquiposHM(), getCasas()]);
  return (
    <PageShell index={3} bajada="Estás en la linterna de un faro en medio del océano, en plena tormenta. Mira por los vidrios, recorre el sitio o baja al islote." ciudad={s.ciudad}>
      <Mundo3D comunidad={habitantes} equiposHM={equiposHM} casas={casas} />
      <details className="mundo-lista">
        <summary>¿Prefieres sin 3D? Ver los destinos como lista</summary>
        <ul>
          {OBJETOS.filter((t, i) => t.href && OBJETOS.findIndex((o) => o.href === t.href) === i).map((t) => (
            <li key={t.id}>{t.externo ? <a href={t.href} target="_blank" rel="noreferrer">{t.etiqueta} ↗</a> : <Link href={t.href!}>{t.etiqueta}</Link>}</li>
          ))}
        </ul>
      </details>
    </PageShell>
  );
}
