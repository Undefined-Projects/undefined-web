import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/Layout';
import { Historial } from '@/components/Historial';
import { PixelAvatar } from '@/components/PixelAvatar';
import { ListaTags } from '@/components/CampoTags';
import { createClient } from '@/lib/supabase/server';
import { getHistorial } from '@/lib/eventos';
import { headHack } from '@/lib/heads';
import { getPersona } from '@/lib/comunidad';
import { TableroInsignias } from '@/components/Insignias';
import { CompartirPerfil } from '@/components/CompartirPerfil';
import { INSIGNIAS } from '@/lib/insignias';

type Props = { params: Promise<{ usuario: string }> };

async function getPerfil(usuario: string) {
  const supabase = await createClient();
  const { data } = await supabase.from('perfiles').select('id, usuario, nombre, github, ciudad, bio, intereses, avatar').eq('usuario', usuario.toLowerCase()).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPersona((await params).usuario);
  if (!p) return { title: 'Hacker' };
  const resumen = [
    p.eventos ? `${p.eventos} ${p.eventos === 1 ? 'evento' : 'eventos'}` : null,
    p.insignias.length ? `${p.insignias.length} ${p.insignias.length === 1 ? 'insignia' : 'insignias'}` : null,
    p.retos ? `${p.retos} ${p.retos === 1 ? 'reto resuelto' : 'retos resueltos'}` : null,
  ].filter(Boolean).join(' · ');
  const description = `${p.nombre} (@${p.usuario}) en la comunidad de Undefined${resumen ? `: ${resumen}` : ''}.`;
  return { title: `${p.nombre} (@${p.usuario})`, description, openGraph: { title: `${p.nombre} (@${p.usuario}) · Undefined`, description, type: 'profile' } };
}

export default async function Page({ params }: Props) {
  const perfil = await getPerfil((await params).usuario);
  if (!perfil) notFound();
  const [historial, persona] = await Promise.all([getHistorial(perfil.id), getPersona(perfil.usuario)]);
  const ganadas = persona?.insignias ?? [];
  return (
    <PageShell head={headHack(perfil.nombre, 'USR')} estado={`@${perfil.usuario}`} back={{ href: '/comunidad', label: 'Comunidad' }}
      bajada={perfil.ciudad || null}>
      <div className="grid-perfil">
        <div className="card card--glass perfil-avatar">
          <PixelAvatar avatar={perfil.avatar} usuario={perfil.usuario} size={176} />
          <span className="mono">@{perfil.usuario}</span>
          {persona?.busca && <span className="chip">Busca equipo</span>}
          <CompartirPerfil usuario={perfil.usuario} nombre={perfil.nombre} className="btn btn--ghost" />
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
        <article className="card card--glass value perfil-insignias">
          <span className="eyebrow">Insignias · {ganadas.length} de {INSIGNIAS.length}</span>
          {ganadas.length ? <TableroInsignias ganadas={ganadas} /> : <p className="muted">Todavía no gana insignias.</p>}
          {persona && persona.retos > 0 && <p className="mono muted">{persona.retos} {persona.retos === 1 ? 'reto resuelto' : 'retos resueltos'}</p>}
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
