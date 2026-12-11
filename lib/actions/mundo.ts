'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

/** Después de guardar o quitar una casita: el 3D World se vuelve a generar para que aparezca de inmediato. */
export async function refrescarMundo() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  revalidatePath('/3d');
  revalidatePath('/cuenta');
  revalidatePath('/barrio');
}
