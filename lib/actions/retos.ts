'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import { clean } from '@/lib/mail';
import { deInput } from '@/lib/hora';
import type { FormState } from './cuenta';

const refrescar = () => { for (const p of ['/admin/retos', '/comunidad']) revalidatePath(p); };

/** Crea un reto (sin `id`) o guarda los cambios de uno existente. Solo organizadores. */
export async function guardarReto(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = clean(fd.get('id'), 40);
  const titulo = clean(fd.get('titulo'), 80);
  const enunciado = clean(fd.get('enunciado'), 4000);
  const respuestas = clean(fd.get('respuestas'), 2000).split('\n').map((r) => r.trim().slice(0, 200)).filter(Boolean).slice(0, 10);
  const puntos = Number(clean(fd.get('puntos'), 1));
  const abre_en = deInput(clean(fd.get('abre_en'), 20));
  const cierra_en = deInput(clean(fd.get('cierra_en'), 20));
  if (titulo.length < 3) return { error: 'El título debe tener al menos 3 caracteres.' };
  if (enunciado.length < 10) return { error: 'Escribe el enunciado del reto.' };
  if (!respuestas.length) return { error: 'Escribe al menos una respuesta aceptada (una por renglón).' };
  if (!Number.isInteger(puntos) || puntos < 1 || puntos > 5) return { error: 'Los puntos van de 1 a 5.' };
  if (!abre_en || !cierra_en) return { error: 'Indica cuándo abre y cuándo cierra.' };
  if (cierra_en <= abre_en) return { error: 'El reto debe cerrar después de abrir.' };
  const datos = {
    titulo, enunciado, respuestas, puntos, abre_en, cierra_en,
    pista: clean(fd.get('pista'), 400) || null,
    explicacion: clean(fd.get('explicacion'), 4000) || null,
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from('retos').update(datos).eq('id', id) : await supabase.from('retos').insert(datos);
  if (error) return { error: error.message };
  refrescar();
  return { ok: id ? 'Reto guardado.' : 'Reto creado.' };
}

export async function borrarReto(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('retos').delete().eq('id', clean(fd.get('id'), 40));
  refrescar();
}
