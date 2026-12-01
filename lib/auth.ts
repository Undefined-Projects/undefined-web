import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

/** Usuario y perfil de la sesión actual (o null). Se calcula una vez por petición. */
export const getSesion = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from('perfiles').select('*').eq('id', user.id).single();
  return perfil ? { user, perfil } : null;
});

export async function requireSesion(next = '/cuenta') {
  const s = await getSesion();
  if (!s) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return s;
}

export async function requireAdmin() {
  const s = await requireSesion('/admin');
  if (!s.perfil.es_admin) redirect('/cuenta');
  return s;
}

/** Solo permite redirigir a rutas internas. */
export const safeNext = (v: unknown, fallback = '/cuenta') =>
  typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') ? v : fallback;
