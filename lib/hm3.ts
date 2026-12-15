import 'server-only';
import { createClient } from './supabase/server';
import { publicClient } from './supabase/public';
import { getEvento, getMiInscripcion, type Evento } from './eventos';
import { APW_RUTA, APW_SLUG } from './apiwars';
import { ALM_RUTA, ALM_SLUG } from './lovecraft';
import { HMB_RUTA, HMB_SLUG } from './hmb';
import { rutaTaller, tallerPorSlug } from './hwl-talleres';

/** HackMeThon 3 · Below Surface vive en /hackmethon; el HackMeThon 2 se mudó a /hackmethon2. */
export const HM3_SLUG = 'hackmethon-3';
export const HM2_SLUG = 'hackmethon-2';

/** Ruta pública de cada evento con página propia (los demás van a /eventos/<slug>). */
export const rutaEdicion = (slug: string) =>
  slug === HM3_SLUG ? '/hackmethon' : slug === HM2_SLUG ? '/hackmethon2' : slug === APW_SLUG ? APW_RUTA : slug === ALM_SLUG ? ALM_RUTA : slug === HMB_SLUG ? HMB_RUTA
  : tallerPorSlug(slug) ? rutaTaller(tallerPorSlug(slug)!) : `/eventos/${slug}`;

/** La edición; si la base no responde, la página se muestra igual con "por definir". */
export async function getHM3(): Promise<Evento | null> {
  try {
    return await getEvento(HM3_SLUG);
  } catch {
    return null;
  }
}

export type EquipoLista = {
  id: string;
  nombre: string;
  capitan: string | null;
  integrantes: string[];
  lleno: boolean;
};

/** Equipos del evento para elegir: nombre, capitán, @usuarios y si ya está completo. */
export async function getEquiposLista(ev: Pick<Evento, 'id' | 'equipo_max'>): Promise<EquipoLista[]> {
  const db = publicClient();
  const [{ data: equipos }, { data: miembros }] = await Promise.all([
    db.from('equipos').select('id, nombre, creado_en').eq('evento_id', ev.id).order('creado_en'),
    db.from('miembros').select('equipo_id, capitan, perfil:perfiles(usuario)').eq('evento_id', ev.id).order('unido_en'),
  ]);
  return (equipos ?? []).map((e) => {
    const mis = (miembros ?? []).filter((m) => m.equipo_id === e.id);
    const usuarios = mis.map((m) => m.perfil?.usuario).filter((u): u is string => !!u);
    return {
      id: e.id,
      nombre: e.nombre,
      capitan: mis.find((m) => m.capitan)?.perfil?.usuario ?? null,
      integrantes: usuarios,
      lleno: mis.length >= ev.equipo_max,
    };
  });
}

/** Dónde va la persona en el registro: inscrita sin equipo, dentro de un equipo, o todavía no. */
export async function getMiEstado(eventoId: string, perfilId: string) {
  const supabase = await createClient();
  const [{ data: sin }, equipo] = await Promise.all([
    supabase.from('sin_equipo').select('visible, nota').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle(),
    getMiInscripcion(eventoId, perfilId),
  ]);
  return { inscrito: !!sin || !!equipo, equipo, busqueda: sin };
}
