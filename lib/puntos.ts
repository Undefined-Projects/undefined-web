import 'server-only';
import { publicClient } from './supabase/public';
import type { TipoEvento } from './eventos';
import { getLogrosBarrio, puntosBarrio } from './barrio';

/**
 * Puntos de comunidad. Solo cuentan eventos finalizados.
 * Ajusta aquí las reglas: se recalculan solas en todas las tablas.
 */
export const REGLAS = {
  taller: 2,          // por asistir a un taller
  participar: 2,      // por participar en un concurso o HackMeThon
  fase: 1,            // por cada fase completada (calificación fases + tiempo)
  podio: [0, 5, 3, 2], // 1.º, 2.º, 3.º lugar
  // Retos de la semana: cada uno da sus propios puntos (1 a 5, los define quien lo publica). Solo en el ranking global.
  // Concurso de casitas del Barrio: ver PUNTOS_BARRIO en lib/barrio.ts. Solo en el ranking global.
} as const;

export type FilaRanking = { usuario: string; nombre: string; avatar: string | null; eventos: number; talleres: number; podios: number; fases: number; retos: number; barrio: number; puntos: number };

/** Ranking de personas (con cuenta). Sin `tipo` es el global; con `tipo` es el de esa serie. */
export async function getRanking(tipo?: TipoEvento, limite = 25): Promise<FilaRanking[]> {
  const db = publicClient();
  let q = db.from('eventos').select('id, tipo, calificacion').eq('estado', 'finalizada');
  if (tipo) q = q.eq('tipo', tipo);
  const { data } = await q;
  const eventos = data ?? [];
  const ids = eventos.map((e) => e.id);
  const [{ data: miembros }, { data: pos }, { data: retos }, barrio, { data: perfiles }] = await Promise.all([
    ids.length ? db.from('miembros').select('evento_id, equipo_id, asistio, perfil:perfiles(usuario, nombre, avatar)').in('evento_id', ids).not('perfil_id', 'is', null) : Promise.resolve({ data: [] }),
    ids.length ? db.from('tabla_posiciones').select('*').in('evento_id', ids) : Promise.resolve({ data: [] }),
    tipo ? Promise.resolve({ data: [] }) : db.from('reto_resueltos').select('puntos, perfil:perfiles(usuario, nombre, avatar)'),
    tipo ? Promise.resolve(null) : getLogrosBarrio(),
    tipo ? Promise.resolve({ data: [] }) : db.from('perfiles').select('id, usuario, nombre, avatar'),
  ]);
  const acum = new Map<string, FilaRanking>();
  const fila = (p: { usuario: string; nombre: string; avatar: string | null }) =>
    acum.get(p.usuario) ?? { ...p, eventos: 0, talleres: 0, podios: 0, fases: 0, retos: 0, barrio: 0, puntos: 0 };
  for (const x of retos ?? []) {
    if (!x.perfil) continue;
    const r = fila(x.perfil);
    r.retos += 1;
    r.puntos += x.puntos;
    acum.set(x.perfil.usuario, r);
  }
  if (barrio) for (const p of perfiles ?? []) {
    const pts = puntosBarrio(barrio.logros.get(p.id));
    if (!pts) continue;
    const r = fila({ usuario: p.usuario, nombre: p.nombre, avatar: p.avatar });
    r.barrio += pts; r.puntos += pts;
    acum.set(p.usuario, r);
  }
  for (const m of miembros ?? []) {
    if (!m.perfil) continue;
    const ev = eventos.find((e) => e.id === m.evento_id)!;
    const r = fila(m.perfil);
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
