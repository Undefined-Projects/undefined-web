import 'server-only';
import { cache } from 'react';
import { publicClient } from './supabase/public';
import { lugar } from './eventos';
import type { IdInsignia } from './insignias';
import { getLogrosBarrio } from './barrio';

/** Una persona de la comunidad con lo que ha hecho y sus insignias. */
export type Persona = {
  id: string;
  usuario: string;
  nombre: string;
  avatar: string | null;
  intereses: string[];
  en_mundo: boolean;
  creado_en: string;
  /** Eventos en los que participó (talleres: solo si asistió). */
  eventos: number;
  /** Mejor lugar en un podio (0 = ninguno). */
  podio: 0 | 1 | 2 | 3;
  retos: number;
  insignias: IdInsignia[];
  /** Está en el tablero "Busco equipo" de algún evento abierto. */
  busca: boolean;
};

const FUNDADORES = 50;

/**
 * Todo lo que necesitan /comunidad, los perfiles y su imagen para compartir, en una sola pasada.
 * Se calcula una vez por petición. Todas las lecturas son públicas.
 */
export const getComunidad = cache(async () => {
  const db = publicClient();
  const [{ data: perfiles }, { data: miembros }, { data: eventos }, { data: casas }, { data: retos }] = await Promise.all([
    db.from('perfiles').select('id, usuario, nombre, avatar, intereses, en_mundo, creado_en').order('creado_en'),
    db.from('miembros').select('perfil_id, equipo_id, evento_id, capitan, asistio').not('perfil_id', 'is', null),
    db.from('eventos').select('id, slug, tipo, estado, modalidad, calificacion'),
    db.from('casas').select('perfil_id'),
    db.from('reto_resueltos').select('perfil_id'),
  ]);
  const finalizados = (eventos ?? []).filter((e) => e.estado === 'finalizada').map((e) => e.id);
  const abiertos = (eventos ?? []).filter((e) => e.modalidad === 'equipos' && (e.estado === 'inscripciones' || e.estado === 'en_curso'));
  const [{ data: pos }, buscando, { logros }] = await Promise.all([
    finalizados.length ? db.from('tabla_posiciones').select('*').in('evento_id', finalizados) : Promise.resolve({ data: [] }),
    Promise.all(abiertos.map((e) => db.rpc('buscan_equipo', { p_evento: e.slug }).then(({ data }) => data ?? []))),
    getLogrosBarrio(),
  ]);

  const evento = new Map((eventos ?? []).map((e) => [e.id, e]));
  const conCasa = new Set((casas ?? []).map((c) => c.perfil_id));
  const busca = new Set(buscando.flat().map((b) => b.usuario));
  const retosDe = new Map<string, number>();
  for (const r of retos ?? []) retosDe.set(r.perfil_id, (retosDe.get(r.perfil_id) ?? 0) + 1);

  type Acum = { eventos: number; podio: 0 | 1 | 2 | 3; hm: boolean; capitan: boolean; taller: boolean; companeros: Set<string> };
  const acum = new Map<string, Acum>();
  const equipos = new Map<string, string[]>(); // equipo → perfiles (solo eventos por equipos)
  for (const m of miembros ?? []) {
    const ev = evento.get(m.evento_id);
    if (!ev || !m.perfil_id) continue;
    const a = acum.get(m.perfil_id) ?? { eventos: 0, podio: 0, hm: false, capitan: false, taller: false, companeros: new Set() };
    acum.set(m.perfil_id, a);
    if (m.capitan && ev.modalidad === 'equipos') a.capitan = true;
    if (ev.modalidad === 'equipos') equipos.set(m.equipo_id, [...(equipos.get(m.equipo_id) ?? []), m.perfil_id]);
    if (ev.calificacion === 'asistencia' && ev.estado === 'finalizada' && !m.asistio) continue;
    a.eventos += 1;
    if (ev.estado === 'finalizada' && ev.tipo === 'hackmethon') a.hm = true;
    if (ev.estado === 'finalizada' && ev.calificacion === 'asistencia') a.taller = true;
    const l = lugar(pos?.find((x) => x.equipo_id === m.equipo_id) ?? null, ev.estado);
    if (l && (!a.podio || l < a.podio)) a.podio = l;
  }
  const enlaces: [string, string][] = [];
  for (const ids of equipos.values()) {
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      enlaces.push([ids[i], ids[j]]);
      acum.get(ids[i])?.companeros.add(ids[j]);
      acum.get(ids[j])?.companeros.add(ids[i]);
    }
  }

  const personas: Persona[] = (perfiles ?? []).map((p, i) => {
    const a = acum.get(p.id);
    const nRetos = retosDe.get(p.id) ?? 0;
    const ins: IdInsignia[] = [];
    if (i < FUNDADORES) ins.push('fundador');
    if (a?.hm) ins.push('veterano');
    if (a?.podio) ins.push('podio');
    if (a?.capitan) ins.push('capitan');
    if ((a?.companeros.size ?? 0) >= 4) ins.push('red');
    if (a?.taller) ins.push('aprendiz');
    if (nRetos >= 1) ins.push('retador');
    if (nRetos >= 5) ins.push('mente');
    if (conCasa.has(p.id)) ins.push('vecino');
    if (p.avatar) ins.push('artista');
    const lb = logros.get(p.id);
    if (lb?.concursos) ins.push('anfitrion');
    if (lb?.lugares.includes(1)) ins.push('arquitecto');
    return {
      id: p.id, usuario: p.usuario, nombre: p.nombre, avatar: p.avatar, intereses: p.intereses ?? [], en_mundo: p.en_mundo, creado_en: p.creado_en,
      eventos: a?.eventos ?? 0, podio: a?.podio ?? 0, retos: nRetos, insignias: ins, busca: busca.has(p.usuario),
    };
  });
  return { personas, enlaces, abiertos };
});

export async function getPersona(usuario: string) {
  const { personas } = await getComunidad();
  return personas.find((p) => p.usuario === usuario.toLowerCase()) ?? null;
}
