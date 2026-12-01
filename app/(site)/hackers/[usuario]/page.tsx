import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/Layout';
import { Historial } from '@/components/Historial';
import { PixelAvatar } from '@/components/PixelAvatar';
import { ListaTags } from '@/components/CampoTags';
import { createClient } from '@/lib/supabase/server';
import { getHistorial } from '@/lib/eventos';
import { headHack } from '@/lib/heads';

type Props = { params: Promise<{ usuario: string }> };

async function getPerfil(usuario: string) {
  const supabase = await createClient();
  const { data } = await supabase.from('perfiles').select('id, usuario, nombre, github, ciudad, bio, intereses, avatar').eq('usuario', usuario.toLowerCase()).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPerfil((await params).usuario);
  return { title: p ? `${p.nombre} (@${p.usuario})` : 'Hacker' };
}

export default async function Page({ params }: Props) {
  const perfil = await getPerfil((await params).usuario);
  if (!perfil) notFound();
  const historial = await getHistorial(perfil.id);
  return (
    <PageShell head={headHack(perfil.nombre, 'USR')} estado={`@${perfil.usuario}`} back={{ href: '/comunidad', label: 'Comunidad' }}
      bajada={perfil.ciudad || null}>
      <div className="grid-perfil">
        <div className="card card--glass perfil-avatar">
          <PixelAvatar avatar={perfil.avatar} usuario={perfil.usuario} size={176} />
          <span className="mono">@{perfil.usuario}</span>
        </div>
        {(perfil.bio || perfil.intereses?.length) ? (
          <article className="card card--glass value perfil-sobre">
            {perfil.bio && <><span className="eyebrow">Descripción</span><p className="perfil-bio">{perfil.bio}</p></>}
            {perfil.intereses?.length ? <><span className="eyebrow">Intereses</span><ListaTags tags={perfil.intereses} /></> : null}
          </article>
        ) : null}
        <article className="card card--glass value">
          <span className="eyebrow">Eventos</span>
          <Historial items={historial} vacio="Aún no participa en ningún evento." />
        </article>
        {perfil.github && (
          <a className="card card--light value perfil-gh" href={`https://github.com/${perfil.github}`} target="_blank" rel="noreferrer">
            <span className="eyebrow">GitHub</span><strong>github.com/{perfil.github} ↗</strong>
          </a>
        )}
      </div>
    </PageShell>
  );
}
