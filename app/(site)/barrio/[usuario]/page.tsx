import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/Layout';
import { Casa3D } from '@/components/casa/Casa3D';
import { Votar } from '@/components/barrio/Votar';
import { CompartirPerfil } from '@/components/CompartirPerfil';
import { PixelAvatar } from '@/components/PixelAvatar';
import { createClient } from '@/lib/supabase/server';
import { publicClient } from '@/lib/supabase/public';
import { CATEGORIAS, ES_CATEGORIA, faseDe, getCasasBarrio, getConcursoActual, getResultados, type CasaBarrio } from '@/lib/barrio';
import { fechaHora } from '@/lib/hora';
import { HEAD_BARRIO } from '@/lib/heads';
import { ADORNOS, MATERIALES, TECHOS, leerDiseno } from '@/lib/mundo3d/casa';

type Props = { params: Promise<{ usuario: string }> };

/** La casita que se muestra: la del concurso si está congelada, si no la de ahora. */
async function getCasa(usuario: string) {
  const u = usuario.toLowerCase();
  const c = await getConcursoActual();
  const enConcurso = (await getCasasBarrio(c)).find((k) => k.usuario === u) ?? null;
  if (enConcurso) return { c, casa: enConcurso, participa: !!c };
  const { data } = await publicClient().from('casas').select('perfil_id, parcela, diseno, perfiles!inner(usuario, nombre, avatar, en_mundo)').eq('perfiles.usuario', u).eq('perfiles.en_mundo', true).maybeSingle();
  if (!data) return null;
  const casa: CasaBarrio = { perfil_id: data.perfil_id, parcela: data.parcela, diseno: data.diseno, usuario: data.perfiles.usuario, nombre: data.perfiles.nombre, avatar: data.perfiles.avatar };
  return { c, casa, participa: false };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getCasa((await params).usuario);
  if (!r) return { title: 'Casita no encontrada' };
  const votando = r.c && r.participa && faseDe(r.c) === 'votacion';
  return {
    title: `La casita de @${r.casa.usuario}`,
    description: votando ? `Vota por la casita de @${r.casa.usuario} en ${r.c!.nombre}.` : `La casita de ${r.casa.nombre} en El Barrio del Undefined 3D World.`,
  };
}

export default async function Page({ params }: Props) {
  const r = await getCasa((await params).usuario);
  if (!r) notFound();
  const { c, casa, participa } = r;
  const fase = c ? faseDe(c) : null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: votos }, { data: yo }, resultados] = await Promise.all([
    c && user && fase === 'votacion' ? supabase.from('concurso_votos').select('categoria, casa:concurso_casas(perfiles(usuario))').eq('concurso_id', c.id) : Promise.resolve({ data: [] }),
    user ? supabase.from('perfiles').select('es_admin').eq('id', user.id).maybeSingle() : Promise.resolve({ data: null }),
    c && participa && fase === 'resultados' ? getResultados(c) : Promise.resolve([]),
  ]);
  const mios = Object.fromEntries((votos ?? []).map((v) => [v.categoria, v.casa?.perfiles?.usuario ?? ''])) as Record<string, string>;
  const d = leerDiseno(casa.diseno);
  const propia = user?.id === casa.perfil_id;
  const lugares = resultados.filter((x) => x.usuario === casa.usuario && x.lugar <= 3);
  const resumen = [
    `${d.pisos} ${d.pisos === 1 ? 'piso' : 'pisos'}`, `techo ${TECHOS[d.techoEstilo].toLowerCase()}`, `muros de ${MATERIALES[d.material].toLowerCase()}`,
    d.objetos.length ? `${d.objetos.length} ${d.objetos.length === 1 ? 'adorno' : 'adornos'} (${[...new Set(d.objetos.map(([k]) => ADORNOS[k][0].toLowerCase()))].slice(0, 4).join(', ')})` : null,
    d.mural ? 'mural propio' : null,
  ].filter(Boolean).join(' · ');

  return (
    <PageShell head={{ ...HEAD_BARRIO, title: `La casita de @${casa.usuario}` }} back={{ href: '/barrio', label: 'El Barrio' }}
      bajada={<>Parcela {casa.parcela + 1} · {resumen}</>}>
      <div className="casa-taller">
        <div className="casa-taller-vista">
          <Casa3D diseno={d} usuario={casa.usuario} avatar={casa.avatar} />
          {c && participa && fase !== 'construccion' && <p className="mono muted">Así estaba al cerrar la construcción del concurso ({fechaHora(c.construccion_hasta)}).</p>}
        </div>
        <div className="stack">
          <article className="card card--glass value">
            <div className="barrio-dueno">
              <PixelAvatar avatar={casa.avatar} usuario={casa.usuario} size={48} />
              <div><strong>{casa.nombre}</strong><Link href={`/hackers/${casa.usuario}`} className="text-link text-link--light">@{casa.usuario} · ver perfil →</Link></div>
            </div>
            <div className="row-actions">
              <CompartirPerfil usuario={casa.usuario} nombre={casa.nombre} ruta={`/barrio/${casa.usuario}`} className="btn btn--outline-light"
                etiqueta={propia ? 'Compartir mi casita' : 'Compartir esta casita'}
                texto={c && participa && fase === 'votacion' ? `¡Vota por la casita de @${casa.usuario} en ${c.nombre}!` : `La casita de @${casa.usuario} en El Barrio de Undefined`} />
              {propia && <Link className="btn btn--accent" href="/cuenta/casita">Editar mi casita →</Link>}
            </div>
          </article>

          {c && (
            <article className="card card--accent value">
              <span className="eyebrow">{c.nombre}</span>
              {!participa && <p>Esta casita se construyó después del cierre, así que no participa en este concurso. ¡Ya estará en el próximo!</p>}
              {participa && fase === 'construccion' && <p>La votación empieza el {fechaHora(c.construccion_hasta)}. Hasta entonces la casita todavía puede cambiar.</p>}
              {participa && fase === 'votacion' && <>
                <p>Vota hasta el {fechaHora(c.votacion_hasta)} · tienes un voto por categoría.</p>
                <Votar concurso={c.id} casa={casa.usuario} sesion={!!user} propia={propia} admin={!!yo?.es_admin} mios={mios}
                  categorias={c.categorias.filter(ES_CATEGORIA).map((id) => ({ id, ...CATEGORIAS[id] }))} />
              </>}
              {participa && fase === 'resultados' && (lugares.length
                ? <ul className="barrio-categorias">{lugares.map((x) => <li key={x.categoria}><b>{['', '🥇 1.er', '🥈 2.º', '🥉 3.er'][x.lugar]} lugar</b> · {CATEGORIAS[x.categoria].nombre} <span className="muted">({x.votos} {x.votos === 1 ? 'voto' : 'votos'})</span></li>)}</ul>
                : <p>¡Gracias por participar! Mira <Link href="/barrio">quiénes ganaron</Link>.</p>)}
            </article>
          )}
        </div>
      </div>
    </PageShell>
  );
}
