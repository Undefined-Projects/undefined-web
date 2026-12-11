import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { CasaEditor } from '@/components/CasaEditor';
import { CuentaTabs } from '@/components/CuentaTabs';
import { createClient } from '@/lib/supabase/server';
import { DISENO_INICIAL, leerDiseno } from '@/lib/mundo3d/casa';
import { requireSesion } from '@/lib/auth';
import { HEAD_CUENTA } from '@/lib/heads';

export const metadata: Metadata = { title: 'Tu casita' };

export default async function Page() {
  const { perfil } = await requireSesion('/cuenta/casita');
  const supabase = await createClient();
  const { data: casa } = await supabase.from('casas').select('parcela, diseno').eq('perfil_id', perfil.id).maybeSingle();
  return (
    <PageShell head={{ ...HEAD_CUENTA, title: 'Tu casita' }} back={{ href: '/cuenta', label: 'Tu cuenta' }}
      bajada={<>Cada persona de la comunidad tiene una parcela en <b>El Barrio</b> del <Link href="/3d">Undefined 3D World</Link>. Diseña tu casita, gírala para verla por todos lados y guárdala: aparecerá allá con tu buzón y tu @usuario.</>}>
      <CuentaTabs actual="casita" />
      <CasaEditor inicial={casa ? leerDiseno(casa.diseno) : DISENO_INICIAL} parcela={casa?.parcela ?? null} usuario={perfil.usuario} avatar={perfil.avatar} />
    </PageShell>
  );
}
