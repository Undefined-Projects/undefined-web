'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { clean } from '@/lib/mail';
import type { FormState } from './cuenta';

/** Responde el reto de la semana. Las funciones de la base están en supabase/migrations/20261212000000_comunidad.sql. */
export async function responderReto(_: FormState, fd: FormData): Promise<FormState> {
  const respuesta = clean(fd.get('respuesta'), 200);
  if (!respuesta) return { error: 'Escribe tu respuesta.' };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Entra a tu cuenta para responder.' };
  const { data: bien, error } = await supabase.rpc('responder_reto', { p_reto: clean(fd.get('reto'), 40), p_respuesta: respuesta });
  if (error) return { error: error.message };
  if (!bien) return { error: 'No es esa. Inténtalo de nuevo.' };
  revalidatePath('/comunidad');
  revalidatePath('/cuenta');
  return { ok: '¡Correcto! Ya cuenta para el ranking.' };
}

/** Aparecer (o dejar de aparecer) en el tablero "Busco equipo" de un evento, con una nota opcional. */
export async function mostrarmeBuscando(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const visible = fd.get('visible') === 'on';
  const { error } = await supabase.rpc('mostrarme_buscando', {
    p_evento: clean(fd.get('evento'), 80), p_visible: visible, p_nota: clean(fd.get('nota'), 160) || undefined,
  });
  if (error) return { error: error.message };
  for (const p of ['/comunidad', '/hackmethon/registro']) revalidatePath(p);
  return { ok: visible ? 'Listo: ya apareces en "Busco equipo".' : 'Ya no apareces en "Busco equipo".' };
}
