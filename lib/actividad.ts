import 'server-only';
import { publicClient } from './supabase/public';

export type Suceso = { en: string; usuario: string; avatar: string | null; texto: string; href?: string };

/**
 * Actividad reciente de la comunidad, armada con fechas que ya existen en la base:
 * cuentas nuevas, casitas, equipos e inscripciones, y retos resueltos.
 * Solo aparece quien eligió estar en el mundo de la comunidad (perfiles.en_mundo).
 */
export async function getActividad(limite = 10): Promise<Suceso[]> {
  const db = publicClient();
  const perfil = 'perfil:perfiles!inner(usuario, avatar, en_mundo)';
  const [{ data: nuevos }, { data: casas }, { data: miembros }, { data: resueltos }, { data: retos }] = await Promise.all([
    db.from('perfiles').select('usuario, avatar, creado_en').eq('en_mundo', true).order('creado_en', { ascending: false }).limit(limite),
    db.from('casas').select(`actualizada, ${perfil}`).eq('perfil.en_mundo', true).order('actualizada', { ascending: false }).limit(limite),
    db.from('miembros').select(`unido_en, capitan, equipo:equipos(nombre), evento:eventos(nombre, modalidad), ${perfil}`)
      .eq('perfil.en_mundo', true).order('unido_en', { ascending: false }).limit(limite),
    db.from('reto_resueltos').select(`reto_id, resuelto_en, ${perfil}`).eq('perfil.en_mundo', true).order('resuelto_en', { ascending: false }).limit(limite),
    db.rpc('retos_publicos'),
  ]);
  const titulo = new Map((retos ?? []).map((r) => [r.id, r.titulo]));
  const s: Suceso[] = [];
  for (const p of nuevos ?? []) s.push({ en: p.creado_en, usuario: p.usuario, avatar: p.avatar, texto: 'se unió a Undefined' });
  for (const c of casas ?? []) s.push({ en: c.actualizada, usuario: c.perfil.usuario, avatar: c.perfil.avatar, texto: 'construyó su casita en El Barrio', href: '/3d' });
  for (const m of miembros ?? []) {
    if (!m.evento) continue;
    const texto = m.evento.modalidad === 'individual' ? `se inscribió a ${m.evento.nombre}`
      : m.capitan ? `fundó el equipo «${m.equipo?.nombre ?? '—'}» para ${m.evento.nombre}`
      : `se unió al equipo «${m.equipo?.nombre ?? '—'}» en ${m.evento.nombre}`;
    s.push({ en: m.unido_en, usuario: m.perfil.usuario, avatar: m.perfil.avatar, texto });
  }
  for (const r of resueltos ?? []) {
    s.push({ en: r.resuelto_en, usuario: r.perfil.usuario, avatar: r.perfil.avatar, texto: `resolvió el reto «${titulo.get(r.reto_id) ?? 'de la semana'}»`, href: '/comunidad#reto' });
  }
  return s.sort((a, b) => b.en.localeCompare(a.en)).slice(0, limite);
}

/** "hace 5 min", "hace 3 h", "hace 2 días" o la fecha, para el registro de actividad. */
export function hace(iso: string, ahora = Date.now()) {
  const min = Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
  return new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Chihuahua', day: 'numeric', month: 'short' }).format(new Date(iso));
}
