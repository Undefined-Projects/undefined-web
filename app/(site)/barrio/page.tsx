import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { Fachada } from '@/components/barrio/Fachada';
import { PixelAvatar } from '@/components/PixelAvatar';
import { createClient } from '@/lib/supabase/server';
import { CATEGORIAS, ES_CATEGORIA, faseDe, getCasasBarrio, getConcursoActual, getConcursos, getParticipacion, getResultados, type Concurso, type Resultado } from '@/lib/barrio';
import { fechaHora } from '@/lib/hora';
import { HEAD_BARRIO } from '@/lib/heads';
import { PARCELAS } from '@/lib/mundo3d/mapa';

export const metadata: Metadata = {
  title: 'El Barrio',
  description: 'Las casitas de la comunidad de Undefined en el 3D World, y el concurso de la casa más bonita del Barrio.',
};

const MEDALLA = ['', '🥇', '🥈', '🥉'];

function Podios({ c, resultados }: { c: Concurso; resultados: Resultado[] }) {
  return (
    <div className="barrio-podios">
      {c.categorias.filter(ES_CATEGORIA).map((cat) => {
        const top = resultados.filter((r) => r.categoria === cat && r.lugar <= 3);
        return (
          <article key={cat} className="card card--glass barrio-podio">
            <span className="eyebrow">{CATEGORIAS[cat].nombre}</span>
            {top.length ? (
              <ol>{top.map((r) => (
                <li key={r.usuario}>
                  <span className="barrio-medalla" aria-label={`${r.lugar}.º lugar`}>{MEDALLA[r.lugar]}</span>
                  <PixelAvatar avatar={r.avatar} usuario={r.usuario} size={28} />
                  <Link href={`/barrio/${r.usuario}`}>@{r.usuario}</Link>
                  <span className="mono muted">{r.votos} {r.votos === 1 ? 'voto' : 'votos'}</span>
                </li>
              ))}</ol>
            ) : <p className="muted">Nadie votó en esta categoría.</p>}
          </article>
        );
      })}
    </div>
  );
}

export default async function Page() {
  const supabase = await createClient();
  const [c, concursos, { data: { user } }] = await Promise.all([getConcursoActual(), getConcursos(), supabase.auth.getUser()]);
  const fase = c ? faseDe(c) : null;
  const [casas, resultados, participacion, { data: misVotos }] = await Promise.all([
    getCasasBarrio(c),
    c && fase === 'resultados' ? getResultados(c) : Promise.resolve([]),
    c && fase === 'votacion' ? getParticipacion(c) : Promise.resolve({} as Record<string, number>),
    c && user && fase === 'votacion' ? supabase.from('concurso_votos').select('categoria, perfil_id').eq('concurso_id', c.id) : Promise.resolve({ data: [] }),
  ]);
  const votadas = new Map<string, string[]>(); // perfil_id → categorías en las que le di mi voto
  for (const v of misVotos ?? []) if (ES_CATEGORIA(v.categoria)) votadas.set(v.perfil_id, [...(votadas.get(v.perfil_id) ?? []), CATEGORIAS[v.categoria].nombre]);
  const premios = new Map<string, Resultado[]>();
  for (const r of resultados) if (r.lugar <= 3) premios.set(r.usuario, [...(premios.get(r.usuario) ?? []), r]);
  const pasados = concursos.filter((x) => x.id !== c?.id && faseDe(x) === 'resultados');
  const resultadosPasados = await Promise.all(pasados.map(getResultados));
  const totalVotos = Object.values(participacion).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <PageShell head={HEAD_BARRIO} back={{ href: '/comunidad', label: 'Comunidad' }}
      bajada={<>Una parcela por persona en el <Link href="/3d">Undefined 3D World</Link>. Hay {casas.length} {casas.length === 1 ? 'casita' : 'casitas'} de {PARCELAS.length} parcelas.</>}>
      <div className="row-actions">
        <Link className="btn btn--accent" href="/cuenta/casita">{user ? 'Diseñar mi casita' : 'Construir mi casita'} →</Link>
        <Link className="btn btn--outline-light" href="/3d">Pasear por el Barrio en 3D →</Link>
      </div>

      {c && (
        <section className="card card--accent barrio-concurso" aria-labelledby="concurso-titulo">
          <span className="eyebrow">{fase === 'construccion' ? '» Concurso · a construir' : fase === 'votacion' ? '» Concurso · votación abierta' : '» Concurso · resultados'}</span>
          <h2 id="concurso-titulo">{c.nombre}</h2>
          {c.descripcion && <p>{c.descripcion}</p>}
          {fase === 'construccion' && <p><b>Diseña tu casita antes del {fechaHora(c.construccion_hasta)}</b> · A esa hora se toma una foto de cada casita: eso es lo que se vota. Después se vota hasta el {fechaHora(c.votacion_hasta)}.</p>}
          {fase === 'votacion' && <p><b>Vota hasta el {fechaHora(c.votacion_hasta)}</b> · Tienes un voto por categoría (puedes cambiarlo) y no puedes votar por tu casita. Los resultados se publican al cerrar. {totalVotos > 0 && <>Van {totalVotos} {totalVotos === 1 ? 'voto' : 'votos'}.</>}</p>}
          {fase === 'resultados' && <p>La votación cerró el {fechaHora(c.votacion_hasta)}. ¡Felicidades a quienes ganaron, y gracias a todo el Barrio por participar!</p>}
          <ul className="barrio-categorias">
            {c.categorias.filter(ES_CATEGORIA).map((cat) => <li key={cat}><b>{CATEGORIAS[cat].nombre}</b> <span className="muted">{CATEGORIAS[cat].como}</span></li>)}
          </ul>
          <p className="mono muted">Premios: insignia de Arquitecto/a del Barrio al 1.er lugar de cada categoría; puntos para el ranking (5, 3 y 2 al podio, y 1 por participar).</p>
        </section>
      )}
      {c && fase === 'resultados' && <Podios c={c} resultados={resultados} />}

      <section aria-labelledby="galeria-titulo" className="stack">
        <h2 id="galeria-titulo" className="eyebrow">{c && fase !== 'construccion' ? `» Las casitas del concurso (${casas.length})` : `» Las casitas del Barrio (${casas.length})`}</h2>
        {casas.length === 0 ? <p className="muted">Todavía no hay casitas. ¡Sé la primera persona en construir la suya!</p> : (
          <ul className="barrio-galeria">
            {casas.map((k) => (
              <li key={k.perfil_id}>
                <Link href={`/barrio/${k.usuario}`} className="barrio-casa">
                  <Fachada diseno={k.diseno} usuario={k.usuario} avatar={k.avatar} />
                  <span className="barrio-casa-pie">
                    <PixelAvatar avatar={k.avatar} usuario={k.usuario} size={24} />
                    <b>@{k.usuario}</b>
                    <span className="mono muted">Parcela {k.parcela + 1}</span>
                  </span>
                  {premios.get(k.usuario)?.map((r) => <span key={r.categoria} className="barrio-premio">{MEDALLA[r.lugar]} {CATEGORIAS[r.categoria].nombre}</span>)}
                  {votadas.get(k.perfil_id) && <span className="barrio-voto">Tu voto: {votadas.get(k.perfil_id)!.join(', ')}</span>}
                  {fase === 'votacion' && !votadas.get(k.perfil_id) && <span className="barrio-cta">Ver y votar →</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pasados.length > 0 && (
        <section aria-labelledby="pasados-titulo" className="stack">
          <h2 id="pasados-titulo" className="eyebrow">» Concursos anteriores</h2>
          {pasados.map((p, i) => (
            <details key={p.id} className="card card--glass">
              <summary><strong>{p.nombre}</strong> <span className="mono muted">· cerró el {fechaHora(p.votacion_hasta)}</span></summary>
              <Podios c={p} resultados={resultadosPasados[i]} />
            </details>
          ))}
        </section>
      )}
    </PageShell>
  );
}
