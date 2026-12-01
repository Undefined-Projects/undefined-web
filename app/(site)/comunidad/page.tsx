import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, SubHead } from '@/components/Layout';
import { Mundo, type NodoMundo } from '@/components/Mundo';
import { RankingTabla } from '@/components/RankingTabla';
import { getSesion } from '@/lib/auth';
import { publicClient } from '@/lib/supabase/public';
import { lugar } from '@/lib/eventos';
import { getRanking, REGLAS } from '@/lib/puntos';
import { headHack } from '@/lib/heads';

export const metadata: Metadata = { title: 'Comunidad' };
export const dynamic = 'force-dynamic';

/** Datos del mundo: @usuario, avatar, en cuántos eventos ha estado, su mejor podio y con quién hizo equipo. */
async function getMundo() {
  const db = publicClient();
  const [{ data: perfiles }, { data: miembros }, { data: eventos }] = await Promise.all([
    db.from('perfiles').select('id, usuario, avatar').eq('en_mundo', true).order('creado_en'),
    db.from('miembros').select('perfil_id, equipo_id, evento_id, asistio').not('perfil_id', 'is', null),
    db.from('eventos').select('id, estado, modalidad, calificacion'),
  ]);
  const { data: pos } = await db.from('tabla_posiciones').select('*').in('evento_id', (eventos ?? []).filter((e) => e.estado === 'finalizada').map((e) => e.id));

  const idx = new Map((perfiles ?? []).map((p, i) => [p.id, i]));
  const nodos: NodoMundo[] = (perfiles ?? []).map((p) => ({ u: p.usuario, ed: 0, podio: 0, av: p.avatar }));
  const equipos = new Map<string, number[]>();
  for (const m of miembros ?? []) {
    const i = idx.get(m.perfil_id!);
    const ev = eventos?.find((e) => e.id === m.evento_id);
    if (i === undefined || !ev) continue;
    if (ev.calificacion === 'asistencia' && ev.estado === 'finalizada' && !m.asistio) continue;
    nodos[i].ed += 1;
    const l = lugar(pos?.find((x) => x.equipo_id === m.equipo_id) ?? null, ev.estado);
    if (l && (!nodos[i].podio || l < nodos[i].podio)) nodos[i].podio = l;
    if (ev.modalidad === 'equipos') equipos.set(m.equipo_id, [...(equipos.get(m.equipo_id) ?? []), i]);
  }
  const enlaces: [number, number][] = [];
  for (const ids of equipos.values()) for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) enlaces.push([ids[a], ids[b]]);
  return { nodos, enlaces };
}

export default async function Page() {
  const [{ nodos, enlaces }, ranking, sesion] = await Promise.all([getMundo(), getRanking(), getSesion()]);
  const yo = sesion?.perfil.en_mundo ? sesion.perfil.usuario : null;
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

      <SubHead title="Ranking global"
        sub={`Todos los eventos: ${REGLAS.taller} por taller asistido, ${REGLAS.participar} por participar en concurso o HackMeThon, ${REGLAS.fase} por fase y ${REGLAS.podio.slice(1).join(' / ')} por podio.`} />
      <RankingTabla filas={ranking} vacio="Se llenará conforme terminen los eventos." />
    </PageShell>
  );
}
