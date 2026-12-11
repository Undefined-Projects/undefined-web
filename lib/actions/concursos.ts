'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import { clean } from '@/lib/mail';
import { deInput } from '@/lib/hora';
import { CATEGORIAS } from '@/lib/barrio';
import type { FormState } from './cuenta';

const refrescar = () => { for (const p of ['/admin/concursos', '/barrio', '/comunidad', '/3d']) revalidatePath(p); };

/** Crea un concurso del Barrio (sin `id`) o guarda los cambios de uno existente. Solo organizadores. */
export async function guardarConcurso(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = clean(fd.get('id'), 40);
  const nombre = clean(fd.get('nombre'), 80);
  const slug = clean(fd.get('slug'), 40).toLowerCase();
  const categorias = fd.getAll('categorias').map(String).filter((c) => c in CATEGORIAS);
  const construccion_hasta = deInput(clean(fd.get('construccion_hasta'), 20));
  const votacion_hasta = deInput(clean(fd.get('votacion_hasta'), 20));
  if (nombre.length < 3) return { error: 'El nombre debe tener al menos 3 caracteres.' };
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { error: 'El identificador solo lleva minúsculas, números y guiones (3 a 40).' };
  if (!categorias.length || categorias.length > 6) return { error: 'Elige de 1 a 6 categorías.' };
  if (!construccion_hasta || !votacion_hasta) return { error: 'Indica cuándo cierra la construcción y cuándo la votación.' };
  if (votacion_hasta <= construccion_hasta) return { error: 'La votación debe cerrar después de la construcción.' };
  const datos = { nombre, slug, categorias, construccion_hasta, votacion_hasta, descripcion: clean(fd.get('descripcion'), 1000) || null };
  const supabase = await createClient();
  if (id) {
    // Si ya se congelaron las casitas no se mueve el cierre de la construcción (lo votado ya es esa copia).
    const { data: antes } = await supabase.from('concursos').select('congelado_en, construccion_hasta').eq('id', id).maybeSingle();
    if (antes?.congelado_en && Date.parse(antes.construccion_hasta) !== Date.parse(construccion_hasta)) return { error: 'Las casitas ya se congelaron: el cierre de la construcción ya no se puede mover.' };
  }
  const { error } = id ? await supabase.from('concursos').update(datos).eq('id', id) : await supabase.from('concursos').insert(datos);
  if (error) return { error: error.message.includes('concursos_slug_key') ? 'Ya hay un concurso con ese identificador.' : error.message };
  refrescar();
  return { ok: id ? 'Concurso guardado.' : 'Concurso creado. Ya aparece en /barrio.' };
}

export async function borrarConcurso(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('concursos').delete().eq('id', clean(fd.get('id'), 40));
  refrescar();
}
