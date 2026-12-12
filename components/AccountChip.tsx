'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PixelAvatar } from './PixelAvatar';

/** ¿Hay una sesión de Supabase guardada en las cookies? (el nombre es sb-<proyecto>-auth-token, a veces partido en .0, .1…) */
const haySesion = () => /(?:^|;\s*)sb-[^=;]*-auth-token/.test(document.cookie);

/**
 * Botón de cuenta en el encabezado. Se resuelve en el navegador para que las páginas
 * de contenido sigan siendo estáticas (no dependen de la sesión).
 * La librería de Supabase solo se descarga cuando hay una sesión guardada: quien visita sin cuenta no la carga.
 */
export function AccountChip() {
  const pathname = usePathname();
  const [sesion, setSesion] = useState<boolean | undefined>(undefined);
  const [usuario, setUsuario] = useState<string | null | undefined>(undefined);
  const [avatar, setAvatar] = useState<string | null>(null);

  // Entrar y salir pasan por el servidor y terminan en otra página: se vuelve a mirar la cookie en cada cambio de ruta.
  useEffect(() => { setSesion(!!process.env.NEXT_PUBLIC_SUPABASE_URL && haySesion()); }, [pathname]);

  useEffect(() => {
    if (sesion === undefined) return;
    if (!sesion) { setUsuario(null); setAvatar(null); return; }
    let vivo = true;
    let soltar = () => {};
    import('@/lib/supabase/client').then(({ createClient }) => {
      if (!vivo) return;
      const supabase = createClient();
      const load = async (uid: string | undefined) => {
        if (!uid) { if (vivo) setUsuario(null); return; }
        const { data } = await supabase.from('perfiles').select('usuario, avatar').eq('id', uid).maybeSingle();
        if (!vivo) return;
        setAvatar(data?.avatar ?? null);
        setUsuario(data?.usuario ?? null);
      };
      supabase.auth.getSession().then(({ data }) => load(data.session?.user.id));
      const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { load(s?.user.id); });
      soltar = () => sub.subscription.unsubscribe();
    });
    return () => { vivo = false; soltar(); };
  }, [sesion]);

  if (usuario === undefined) return <span className="account-chip account-chip--ghost" aria-hidden="true" />;
  return usuario ? (
    <Link href="/cuenta" className="account-chip">{avatar ? <PixelAvatar avatar={avatar} usuario={usuario} size={26} /> : <span className="account-dot" />}@{usuario}</Link>
  ) : (
    <Link href="/entrar" className="account-chip">Entrar</Link>
  );
}
