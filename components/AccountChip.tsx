'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { PixelAvatar } from './PixelAvatar';

/**
 * Botón de cuenta en el encabezado. Se resuelve en el navegador para que las páginas
 * de contenido sigan siendo estáticas (no dependen de la sesión).
 */
export function AccountChip() {
  const [usuario, setUsuario] = useState<string | null | undefined>(undefined);
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setUsuario(null); return; }
    const supabase = createClient();
    const load = async (uid: string | undefined) => {
      if (!uid) return setUsuario(null);
      const { data } = await supabase.from('perfiles').select('usuario, avatar').eq('id', uid).maybeSingle();
      setAvatar(data?.avatar ?? null);
      setUsuario(data?.usuario ?? null);
    };
    supabase.auth.getSession().then(({ data }) => load(data.session?.user.id));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { load(session?.user.id); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (usuario === undefined) return <span className="account-chip account-chip--ghost" aria-hidden="true" />;
  return usuario ? (
    <Link href="/cuenta" className="account-chip">{avatar ? <PixelAvatar avatar={avatar} usuario={usuario} size={26} /> : <span className="account-dot" />}@{usuario}</Link>
  ) : (
    <Link href="/entrar" className="account-chip">Entrar</Link>
  );
}
