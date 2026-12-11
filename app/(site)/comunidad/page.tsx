import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, SubHead } from '@/components/Layout';
import { Mundo, type NodoMundo } from '@/components/Mundo';
import { RankingTabla } from '@/components/RankingTabla';
import { FormBuscando, TableroBuscando, type MiBusqueda } from '@/components/BuscoEquipo';
import { RetoSemana, RetosPasados } from '@/components/RetoSemana';
import { Actividad } from '@/components/Actividad';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { publicClient } from '@/lib/supabase/public';
import { getComunidad } from '@/lib/comunidad';
import { getActividad } from '@/lib/actividad';
import { getResueltos, getRetos } from '@/lib/retos';
import { getRanking, REGLAS } from '@/lib/puntos';
import { HM3_SLUG } from '@/lib/hm3';
import { headHack } from '@/lib/heads';

export const metadata: Metadata = { title: 'Comunidad' };
export const dynamic = 'force-dynamic';

/** Dónde se inscribe uno a cada evento. */
const registro = (slug: string) => (slug === HM3_SLUG ? '/hackmethon/registro' : `/eventos/${slug}`);

/** Datos del mundo: cada persona visible, con sus eventos, podio, insignias, intereses y con quién hizo equipo. */
async function getMundo() {
  const { personas, enlaces, abiertos } = await getComunidad();
  const visibles = personas.filter((p) => p.en_mundo);
  const idx = new Map(visibles.map((p, i) => [p.id, i]));
  const nodos: NodoMundo[] = visibles.map((p) => ({ u: p.usuario, ed: p.eventos, podio: p.podio, av: p.avatar, ins: p.insignias, tags: p.intereses, busca: p.busca }));
  const pares = enlaces.map(([a, b]) => [idx.get(a), idx.get(b)]).filter((x): x is [number, number] => x[0] !== undefined && x[1] !== undefined);
  return { nodos, enlaces: pares, abiertos };
}

/** Tablero "Busco equipo" de cada evento abierto por equipos, y si quien mira está inscrito sin equipo. */
async function getBuscando(abiertos: { id: string; slug: string }[], perfilId: string | null) {
  const db = publicClient();
  const supabase = perfilId ? await createClient() : null;
  const [{ data: nombres }, ...tableros] = await Promise.all([
    db.from('eventos').select('slug, nombre').in('slug', abiertos.map((e) => e.slug)),
    ...abiertos.map(async (e) => {
      const [{ data: personas }, mio] = await Promise.all([
        db.rpc('buscan_equipo', { p_evento: e.slug }),
        supabase ? supabase.from('sin_equipo').select('visible, nota').eq('evento_id', e.id).eq('perfil_id', perfilId!).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      return { slug: e.slug, personas: personas ?? [], mi: (mio.data ?? null) as MiBusqueda };
    }),
  ]);
  return tableros.map((t) => ({ ...t, nombre: nombres?.find((n) => n.slug === t.slug)?.nombre ?? t.slug }));
}

export default async function Page() {
  const sesion = await getSesion();
  const [{ nodos, enlaces, abiertos }, ranking, retos, actividad] = await Promise.all([getMundo(), getRanking(), getRetos(), getActividad()]);
  const [buscando, resueltos] = await Promise.all([
    getBuscando(abiertos, sesion?.perfil.id ?? null),
    getResueltos([retos.actual, ...retos.otros, ...retos.cerrados].filter((r) => r !== null).map((r) => r.id), sesion?.perfil.id),
  ]);
  const yo = sesion?.perfil.en_mundo ? sesion.perfil.usuario : null;
  const abiertosReto = [retos.actual, ...retos.otros].filter((r) => r !== null);
  return (
    <PageShell head={headHack('Comunidad', 'NET')} estado={`${nodos.length} ${nodos.length === 1 ? 'persona' : 'personas'} en línea`}
      back={{ href: '/hackmethon', label: 'HackMeThon' }}
      bajada={sesion
        ? (sesion.perfil.en_mundo ? 'Cada bolita es alguien de Undefined. Las líneas unen a quienes han hecho equipo.' : <>No apareces en el mundo. Puedes activarlo en <Link className="text-link" href="/cuenta">tu cuenta</Link>.</>)
        : <>Cada bolita es alguien de Undefined. <Link className="text-link" href="/registro?next=/comunidad">Crea tu cuenta</Link> para aparecer.</>}>
      {nodos.length === 0 ? <p className="muted">Todavía no hay nadie en el mundo. ¡Sé la primera persona!</p> : <Mundo nodos={nodos} enlaces={enlaces} yo={yo} />}
      <details className="mundo-lista">
        <summary>Ver como lista</summary>
        <ul>{nodos.map((n) => <li key={n.u}><Link href={`/hackers/${n.u}`}>@{n.u}</Link></li>)}</ul>
      </details>

      {buscando.map((t) => (
        <section key={t.slug} className="stack" aria-labelledby={`busco-${t.slug}`}>
          <SubHead title={`Busco equipo · ${t.nombre}`} sub="Personas inscritas que todavía no tienen equipo. Abre su perfil para ver qué les gusta y cómo contactarles." />
          <TableroBuscando personas={t.personas} vacio="Nadie se ha anotado todavía." />
          {t.mi ? (
            <div className="card card--glass value">
              <span className="eyebrow">Estás inscrito sin equipo</span>
              <FormBuscando evento={t.slug} mi={t.mi} />
            </div>
          ) : (
            <p className="mono muted">
              ¿También buscas equipo? <Link className="text-link" href={registro(t.slug)}>Inscríbete al evento</Link> y luego actívalo aquí o en el registro.
            </p>
          )}
        </section>
      ))}

      <Link href="/barrio" className="card card--glass value edicion-card">
        <span className="eyebrow">» El Barrio</span>
        <strong>La casa más bonita del Barrio →</strong>
        <span>Mira las casitas de la comunidad, vota en el concurso y diseña la tuya.</span>
      </Link>

      <div className="comunidad-grid">
        <section id="reto" className="stack" aria-label="Reto de la semana">
          {abiertosReto.length ? abiertosReto.map((r) => (
            <RetoSemana key={r.id} reto={r} resolvieron={resueltos.primeros.get(r.id) ?? []} resuelto={resueltos.mios.has(r.id)} sesion={!!sesion} />
          )) : <div className="card card--glass value"><span className="eyebrow">Reto de la semana</span><span>El próximo reto se publica pronto.</span></div>}
          <RetosPasados retos={retos.cerrados} resueltos={resueltos.primeros} />
        </section>
        <section className="card card--glass value" aria-labelledby="actividad-titulo">
          <span id="actividad-titulo" className="eyebrow">» Actividad reciente</span>
          <Actividad sucesos={actividad} />
        </section>
      </div>

      <SubHead title="Ranking global"
        sub={`Todos los eventos: ${REGLAS.taller} por taller asistido, ${REGLAS.participar} por participar en concurso o HackMeThon, ${REGLAS.fase} por fase y ${REGLAS.podio.slice(1).join(' / ')} por podio. Los retos de la semana suman sus propios puntos, y el concurso de casitas del Barrio da 1 por participar y 5 / 3 / 2 por podio en cada categoría.`} />
      <RankingTabla filas={ranking} retos vacio="Se llenará conforme terminen los eventos." />
    </PageShell>
  );
}
