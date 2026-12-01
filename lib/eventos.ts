import 'server-only';
import { createClient } from './supabase/server';
import { publicClient } from './supabase/public';
import type { Database } from './supabase/types';

type T = Database['public'];
export type Evento = T['Tables']['eventos']['Row'];
export type Fase = T['Tables']['fases']['Row'];
export type TipoEvento = T['Enums']['tipo_evento'];
export type Posicion = T['Views']['tabla_posiciones']['Row'];

export const TIPOS: Record<TipoEvento, string> = { hackmethon: 'HackMeThon', concurso: 'Concurso', taller: 'Taller' };
export const TIPOS_PLURAL: Record<TipoEvento, string> = { hackmethon: 'HackMeThon', concurso: 'Concursos', taller: 'Talleres' };
export const ESTADOS: Record<Evento['estado'], string> = {
  proxima: 'Próximamente', inscripciones: 'Inscripciones abiertas', en_curso: 'En curso', finalizada: 'Finalizado',
};
export const MODALIDADES: Record<Evento['modalidad'], string> = { equipos: 'Por equipos', individual: 'Individual' };
export const CALIFICACIONES: Record<Evento['calificacion'], string> = {
  fases_tiempo: 'Fases + tiempo', puntos: 'Puntos', asistencia: 'Solo asistencia',
};
export const esCompetencia = (e: Pick<Evento, 'calificacion'>) => e.calificacion !== 'asistencia';

/** Lecturas públicas (sin sesión). */
export async function getEventos(tipo?: TipoEvento) {
  let q = publicClient().from('eventos').select('*').order('inicia_en', { ascending: false, nullsFirst: true });
  if (tipo) q = q.eq('tipo', tipo);
  const { data } = await q;
  return data ?? [];
}

/** Próximos (aún no finalizan, el más cercano primero) y pasados (el más reciente primero). */
export async function getAgenda() {
  const todos = await getEventos();
  const fecha = (e: Evento) => e.inicia_en ?? '9999';
  const proximos = todos.filter((e) => e.estado !== 'finalizada').sort((a, b) => fecha(a).localeCompare(fecha(b)));
  const pasados = todos.filter((e) => e.estado === 'finalizada');
  return { proximos, pasados };
}

export async function getEvento(slug: string) {
  const { data } = await publicClient().from('eventos').select('*').eq('slug', slug).maybeSingle();
  return data;
}

export async function getFases(eventoId: string) {
  const { data } = await publicClient().from('fases').select('*').eq('evento_id', eventoId).order('orden');
  return data ?? [];
}

export async function contarInscritos(eventoId: string) {
  const db = publicClient();
  const [{ count: equipos }, { count: personas }] = await Promise.all([
    db.from('equipos').select('id', { count: 'exact', head: true }).eq('evento_id', eventoId),
    db.from('miembros').select('id', { count: 'exact', head: true }).eq('evento_id', eventoId),
  ]);
  return { equipos: equipos ?? 0, personas: personas ?? 0 };
}

/** Tabla con integrantes y qué fases completó cada participante. */
export async function getTabla(eventoId: string) {
  const db = publicClient();
  const [{ data: filas }, { data: miembros }, { data: avances }] = await Promise.all([
    db.from('tabla_posiciones').select('*').eq('evento_id', eventoId).order('posicion', { nullsFirst: false }).order('nombre'),
    db.from('miembros').select('id, equipo_id, nombre, capitan, asistio, perfil:perfiles(usuario, nombre, avatar)').eq('evento_id', eventoId).order('unido_en'),
    db.from('avances').select('equipo_id, fase_id, completada_en, equipos!inner(evento_id)').eq('equipos.evento_id', eventoId),
  ]);
  return (filas ?? []).map((f) => ({
    ...f,
    miembros: (miembros ?? []).filter((m) => m.equipo_id === f.equipo_id),
    avances: (avances ?? []).filter((a) => a.equipo_id === f.equipo_id),
  }));
}
export type FilaTabla = Awaited<ReturnType<typeof getTabla>>[number];

/** Lecturas con la sesión del visitante. */
export async function getMiInscripcion(eventoId: string, perfilId: string) {
  const supabase = await createClient();
  const { data: m } = await supabase.from('miembros').select('id, equipo_id, capitan, asistio').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  if (!m) return null;
  const [{ data: equipo }, { data: cod }, { data: integrantes }] = await Promise.all([
    supabase.from('equipos').select('*').eq('id', m.equipo_id).single(),
    supabase.from('equipo_codigos').select('codigo').eq('equipo_id', m.equipo_id).maybeSingle(),
    supabase.from('miembros').select('id, nombre, capitan, perfil:perfiles(usuario, nombre)').eq('equipo_id', m.equipo_id).order('unido_en'),
  ]);
  if (!equipo) return null;
  return { folio: m.id, asistio: m.asistio, equipo, codigo: cod?.codigo ?? null, capitan: m.capitan, integrantes: integrantes ?? [] };
}

/** Historial de una persona en todos los eventos. */
export async function getHistorial(perfilId: string) {
  const db = publicClient();
  const { data: mis } = await db.from('miembros')
    .select('id, equipo_id, capitan, asistio, evento:eventos(slug, tipo, numero, nombre, estado, calificacion, inicia_en)')
    .eq('perfil_id', perfilId);
  if (!mis?.length) return [];
  const { data: pos } = await db.from('tabla_posiciones').select('*').in('equipo_id', mis.map((m) => m.equipo_id));
  return mis
    .map((m) => ({ ...m, pos: pos?.find((p) => p.equipo_id === m.equipo_id) ?? null }))
    .sort((a, b) => (b.evento?.inicia_en ?? '').localeCompare(a.evento?.inicia_en ?? ''));
}
export type ItemHistorial = Awaited<ReturnType<typeof getHistorial>>[number];

export async function tieneDatos(perfilId: string) {
  const supabase = await createClient();
  const { count } = await supabase.from('datos_personales').select('perfil_id', { count: 'exact', head: true }).eq('perfil_id', perfilId);
  return (count ?? 0) > 0;
}

/** "12 h 05 min" a partir del intervalo de Postgres ("12:05:00", "1 day 02:10:00"). */
export function duracion(iv: unknown): string {
  if (typeof iv !== 'string') return '—';
  const m = iv.match(/(?:(\d+) days? )?(-?\d+):(\d+)(?::(\d+))?/);
  if (!m) return iv;
  const h = Number(m[1] ?? 0) * 24 + Number(m[2]);
  const min = Number(m[3]);
  return h > 0 ? `${h} h ${String(min).padStart(2, '0')} min` : `${min} min`;
}

export const nombreDe = (m: { nombre: string | null; perfil: { usuario: string; nombre: string } | null }) =>
  m.perfil?.nombre ?? m.nombre ?? '—';

/** Lugar con podio solo si el evento ya terminó y el participante puntuó. */
export function lugar(p: Posicion | null, estado?: string | null): 0 | 1 | 2 | 3 {
  if (!p || estado !== 'finalizada' || !p.posicion || p.posicion > 3) return 0;
  const puntuo = p.calificacion === 'puntos' ? p.puntos != null : (p.fases ?? 0) > 0;
  return puntuo ? (p.posicion as 1 | 2 | 3) : 0;
}
