import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { CasaEditor } from '@/components/CasaEditor';
import { CuentaTabs } from '@/components/CuentaTabs';
import { createClient } from '@/lib/supabase/server';
import { DISENO_INICIAL, leerDiseno } from '@/lib/mundo3d/casa';
import { requireSesion } from '@/lib/auth';
import { HEAD_CUENTA } from '@/lib/heads';
import { faseDe, getConcursoActual } from '@/lib/barrio';
import { fechaHora } from '@/lib/hora';

export const metadata: Metadata = { title: 'Tu casita' };

export default async function Page() {
  const { perfil } = await requireSesion('/cuenta/casita');
  const supabase = await createClient();
  const [{ data: casa }, c] = await Promise.all([supabase.from('casas').select('parcela, diseno').eq('perfil_id', perfil.id).maybeSingle(), getConcursoActual()]);
  const fase = c ? faseDe(c) : null;
  return (
    <PageShell head={{ ...HEAD_CUENTA, title: 'Tu casita' }} back={{ href: '/cuenta', label: 'Tu cuenta' }}
      bajada={<>Cada persona de la comunidad tiene una parcela en <b>El Barrio</b> del <Link href="/3d">Undefined 3D World</Link>. Diseña tu casita, gírala para verla por todos lados y guárdala: aparecerá allá con tu buzón y tu @usuario.</>}>
      <CuentaTabs actual="casita" />
      {c && fase === 'construccion' && (
        <div className="card card--accent banner">
          <div><span className="eyebrow">Concurso · {c.nombre}</span><strong>Tienes hasta el {fechaHora(c.construccion_hasta)} para dejar lista tu casita. Luego se vota.</strong></div>
          <Link className="btn btn--dark" href="/barrio">Ver el concurso →</Link>
        </div>
      )}
      {c && fase === 'votacion' && (
        <div className="card card--accent banner">
          <div><span className="eyebrow">Concurso · {c.nombre}</span><strong>¡Ya se está votando! Lo que cambies ahora se ve en el World, pero en el concurso cuenta la casita como estaba al cierre.</strong></div>
          <Link className="btn btn--dark" href="/barrio">Ir a votar →</Link>
        </div>
      )}
      <CasaEditor inicial={casa ? leerDiseno(casa.diseno) : DISENO_INICIAL} parcela={casa?.parcela ?? null} usuario={perfil.usuario} avatar={perfil.avatar} />
    </PageShell>
  );
}
