'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { clean } from '@/lib/mail';
import { HM3_SLUG } from '@/lib/hm3';
import type { FormState } from './cuenta';

/**
 * Registro del HackMeThon 3: inscripción individual → elegir equipo de la lista con su clave
 * (o fundar uno). Las funciones de la base están en supabase/migrations/20261211000000_hackmethon3.sql.
 */
const err = (e: { message?: string } | null) => ({ error: e?.message ?? 'Algo salió mal. Intenta de nuevo.' });
const refrescar = () => {
  for (const p of ['/hackmethon', '/hackmethon/registro', `/eventos/${HM3_SLUG}`, '/eventos', '/comunidad']) revalidatePath(p);
};

/** Paso 1: inscribirse sola o solo al evento (acepta la responsiva). */
export async function inscribirme(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('responsiva') !== 'on') return { error: 'Acepta la responsiva para inscribirte.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('buscar_equipo', { p_evento: HM3_SLUG, p_responsiva: true });
  if (error) return err(error);
  refrescar();
  return { ok: '¡Inscripción lista! Ahora elige tu equipo.' };
}

/** Paso 2a: unirse al equipo elegido con la clave que compartió su capitán. */
export async function unirmeConClave(_: FormState, fd: FormData): Promise<FormState> {
  const equipo = clean(fd.get('equipo'), 40);
  const clave = clean(fd.get('clave'), 12);
  if (!clave) return { error: 'Escribe la clave que te compartió el capitán del equipo.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('unirse_por_lista', { p_equipo: equipo, p_codigo: clave });
  if (error) return err(error);
  refrescar();
  return { ok: '¡A bordo! Ya eres parte del equipo.' };
}

/** Paso 2b: fundar un equipo nuevo (quien lo funda queda de capitán). */
export async function fundarEquipo(_: FormState, fd: FormData): Promise<FormState> {
  const nombre = clean(fd.get('nombre'), 40);
  if (nombre.length < 2) return { error: 'El nombre del equipo debe tener al menos 2 caracteres.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('fundar_equipo', { p_evento: HM3_SLUG, p_nombre: nombre });
  if (error) return err(error);
  refrescar();
  return { ok: 'Equipo fundado. Comparte la clave con tus dos tripulantes.' };
}

/** Salir del equipo: sigues inscrito y vuelves a la lista. */
export async function dejarEquipo(fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc('dejar_equipo', { p_equipo: clean(fd.get('equipo'), 40) });
  refrescar();
}

/** Cancelar la inscripción (solo mientras no tengas equipo). */
export async function cancelarInscripcion() {
  const supabase = await createClient();
  await supabase.rpc('cancelar_sin_equipo', { p_evento: HM3_SLUG });
  refrescar();
}
