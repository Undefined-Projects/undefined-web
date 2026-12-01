import 'server-only';
import { publicClient } from './supabase/public';
import type { TipoEvento } from './eventos';

/**
 * Puntos de comunidad. Solo cuentan eventos finalizados.
 * Ajusta aquí las reglas: se recalculan solas en todas las tablas.
 */
export const REGLAS = {
  taller: 2,          // por asistir a un taller
  participar: 2,      // por participar en un concurso o HackMeThon
  fase: 1,            // por cada fase completada (calificación fases + tiempo)
  podio: [0, 5, 3, 2] // 1.º, 2.º, 3.º lugar
} as const;

export type FilaRanking = { usuario: string; nombre: string; avatar: string | null; eventos: number; talleres: number; podios: number; fases: number; puntos: number };

/** Ranking de personas (con cuenta). Sin `tipo` es el global; con `tipo` es el de esa serie. */
export async function getRanking(tipo?: TipoEvento, limite = 25): Promise<FilaRanking[]> {
  const db = publicClient();
  let q = db.from('eventos').select('id, tipo, calificacion').eq('estado', 'finalizada');
  if (tipo) q = q.eq('tipo', tipo);
  const { data: eventos } = await q;
  if (!eventos?.length) return [];
  const ids = eventos.map((e) => e.id);
  const [{ data: miembros }, { data: pos }] = await Promise.all([
    db.from('miembros').select('evento_id, equipo_id, asistio, perfil:perfiles(usuario, nombre, avatar)').in('evento_id', ids).not('perfil_id', 'is', null),
    db.from('tabla_posiciones').select('*').in('evento_id', ids),
  ]);
  const acum = new Map<string, FilaRanking>();
  for (const m of miembros ?? []) {
    if (!m.perfil) continue;
    const ev = eventos.find((e) => e.id === m.evento_id)!;
    const r = acum.get(m.perfil.usuario) ?? { ...m.perfil, eventos: 0, talleres: 0, podios: 0, fases: 0, puntos: 0 };
    if (ev.calificacion === 'asistencia') {
      if (!m.asistio) continue;
      r.talleres += 1;
      r.puntos += REGLAS.taller;
    } else {
      const p = pos?.find((x) => x.equipo_id === m.equipo_id);
      const puntuo = p && (p.calificacion === 'puntos' ? p.puntos != null : (p.fases ?? 0) > 0);
      const lugar = puntuo && p.posicion && p.posicion <= 3 ? p.posicion : 0;
      r.eventos += 1;
      r.fases += p?.calificacion === 'fases_tiempo' ? p.fases ?? 0 : 0;
      r.podios += lugar ? 1 : 0;
      r.puntos += REGLAS.participar + (p?.calificacion === 'fases_tiempo' ? (p.fases ?? 0) * REGLAS.fase : 0) + REGLAS.podio[lugar];
    }
    acum.set(m.perfil.usuario, r);
  }
  return [...acum.values()].sort((a, b) => b.puntos - a.puntos || b.podios - a.podios || a.usuario.localeCompare(b.usuario)).slice(0, limite);
}
