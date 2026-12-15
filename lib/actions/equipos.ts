'use server';
import { revalidatePath } from 'next/cache';
import { RUTAS_HWL } from '@/lib/hwl-talleres';
import { createClient } from '@/lib/supabase/server';
import { clean } from '@/lib/mail';
import type { FormState } from './cuenta';

const err = (e: { message?: string } | null) => ({ error: e?.message ?? 'Algo salió mal. Intenta de nuevo.' });
const refrescar = (slug: string) => { revalidatePath(`/eventos/${slug}`); revalidatePath('/eventos'); revalidatePath('/hackmethon'); revalidatePath('/hackmethon2'); revalidatePath('/apiwars'); revalidatePath('/lovecraftianmystery'); revalidatePath('/hackmybusiness'); RUTAS_HWL.forEach((r) => revalidatePath(r)); revalidatePath('/comunidad'); };
/** La responsiva es obligatoria para cualquier forma de inscripción. */
const responsiva = (fd: FormData) => fd.get('responsiva') === 'on';

export async function crearEquipo(_: FormState, fd: FormData): Promise<FormState> {
  const evento = clean(fd.get('evento'), 60);
  const nombre = clean(fd.get('nombre'), 40);
  if (nombre.length < 2) return { error: 'El nombre del equipo debe tener al menos 2 caracteres.' };
  const supabase = await createClient();
  if (!responsiva(fd)) return { error: 'Acepta la responsiva para inscribirte.' };
  const { error } = await supabase.rpc('crear_equipo', { p_evento: evento, p_nombre: nombre, p_responsiva: true });
  if (error) return err(error);
  refrescar(evento);
  return { ok: 'Equipo creado.' };
}

export async function unirseEquipo(_: FormState, fd: FormData): Promise<FormState> {
  const evento = clean(fd.get('evento'), 60);
  const codigo = clean(fd.get('codigo'), 12);
  if (!codigo) return { error: 'Escribe el código que te compartió tu equipo.' };
  const supabase = await createClient();
  if (!responsiva(fd)) return { error: 'Acepta la responsiva para inscribirte.' };
  const { error } = await supabase.rpc('unirse_equipo', { p_codigo: codigo, p_responsiva: true });
  if (error) return err(error);
  refrescar(evento);
  return { ok: '¡Listo! Ya eres parte del equipo.' };
}

export async function inscribirse(_: FormState, fd: FormData): Promise<FormState> {
  const evento = clean(fd.get('evento'), 60);
  const supabase = await createClient();
  if (!responsiva(fd)) return { error: 'Acepta la responsiva para inscribirte.' };
  const { error } = await supabase.rpc('inscribirse', { p_evento: evento, p_responsiva: true });
  if (error) return err(error);
  refrescar(evento);
  return { ok: '¡Inscripción lista!' };
}

/** Salir del equipo o cancelar la inscripción individual. */
export async function salirEquipo(fd: FormData) {
  const evento = clean(fd.get('evento'), 60);
  const supabase = await createClient();
  await supabase.rpc('salir_equipo', { p_equipo: clean(fd.get('equipo'), 40) });
  refrescar(evento);
}

export async function actualizarEquipo(_: FormState, fd: FormData): Promise<FormState> {
  const evento = clean(fd.get('evento'), 60);
  const repo = clean(fd.get('repo'), 300);
  if (repo && !/^https?:\/\//.test(repo)) return { error: 'El repositorio debe ser un enlace (https://…).' };
  const supabase = await createClient();
  const { error } = await supabase.from('equipos').update({
    nombre: clean(fd.get('nombre'), 40),
    proyecto: clean(fd.get('proyecto'), 120) || null,
    repo: repo || null,
  }).eq('id', clean(fd.get('equipo'), 40));
  if (error) return err(error);
  refrescar(evento);
  return { ok: 'Equipo actualizado.' };
}

/** "No tengo equipo, agrégame a uno": queda en la lista y los organizadores lo acomodan. */
export async function buscarEquipo(_: FormState, fd: FormData): Promise<FormState> {
  const evento = clean(fd.get('evento'), 60);
  if (!responsiva(fd)) return { error: 'Acepta la responsiva para inscribirte.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('buscar_equipo', { p_evento: evento, p_responsiva: true });
  if (error) return err(error);
  refrescar(evento);
  return { ok: 'Listo: te acomodamos en un equipo y te avisamos.' };
}

export async function cancelarSinEquipo(fd: FormData) {
  const evento = clean(fd.get('evento'), 60);
  const supabase = await createClient();
  await supabase.rpc('cancelar_sin_equipo', { p_evento: evento });
  refrescar(evento);
}
