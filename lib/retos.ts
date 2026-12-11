import 'server-only';
import { publicClient } from './supabase/public';
import type { Database } from './supabase/types';

export type RetoPublico = Database['public']['Functions']['retos_publicos']['Returns'][number];

/** El reto abierto más reciente, los que siguen abiertos y los ya cerrados (con su explicación). */
export async function getRetos() {
  const { data } = await publicClient().rpc('retos_publicos');
  const ahora = new Date().toISOString();
  const abiertos = (data ?? []).filter((r) => r.cierra_en > ahora);
  const cerrados = (data ?? []).filter((r) => r.cierra_en <= ahora);
  return { actual: abiertos[0] ?? null, otros: abiertos.slice(1), cerrados };
}

/** Quiénes resolvieron un reto, en orden de llegada, y los retos que ya resolvió una persona. */
export async function getResueltos(retoIds: string[], perfilId?: string | null) {
  if (!retoIds.length) return { primeros: new Map<string, { usuario: string; avatar: string | null }[]>(), mios: new Set<string>() };
  const { data } = await publicClient().from('reto_resueltos')
    .select('reto_id, perfil_id, resuelto_en, perfil:perfiles(usuario, avatar)').in('reto_id', retoIds).order('resuelto_en');
  const primeros = new Map<string, { usuario: string; avatar: string | null }[]>();
  for (const r of data ?? []) primeros.set(r.reto_id, [...(primeros.get(r.reto_id) ?? []), { usuario: r.perfil.usuario, avatar: r.perfil.avatar }]);
  return { primeros, mios: new Set((data ?? []).filter((r) => r.perfil_id === perfilId).map((r) => r.reto_id)) };
}
