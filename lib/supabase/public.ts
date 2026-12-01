import 'server-only';
import { createClient as crear } from '@supabase/supabase-js';
import type { Database } from './types';

/**
 * Cliente sin sesión (anónimo) para lecturas públicas: no toca cookies,
 * así las páginas que lo usan pueden ser estáticas/ISR (inicio, Eventos).
 */
export const publicClient = () =>
  crear<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
