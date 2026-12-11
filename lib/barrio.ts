import 'server-only';
import { cache } from 'react';
import { publicClient } from './supabase/public';
import type { Database } from './supabase/types';

/**
 * El concurso de la casa más bonita del Barrio.
 * Fases (por fecha): construcción → votación → resultados. Al terminar la construcción la base congela una copia
 * de cada casita (concurso_casas): eso es lo que se vota y se premia, aunque la sigan editando.
 */
export type Concurso = Database['public']['Tables']['concursos']['Row'];
export type Fase = 'construccion' | 'votacion' | 'resultados';

export const CATEGORIAS = {
  bonita: { nombre: 'La más bonita', como: 'La que más te gustaría ver al pasear por el Barrio.' },
  original: { nombre: 'La más original', como: 'La que hizo algo que nadie más se imaginó.' },
  acogedora: { nombre: 'La más acogedora', como: 'Donde te quedarías a tomar un café.' },
  jardin: { nombre: 'El mejor jardín', como: 'Plantas, adornos y suelo: el frente mejor puesto.' },
  navidena: { nombre: 'La más navideña', como: 'Luces, nieve, nacimiento, piñata… espíritu decembrino.' },
  jurado: { nombre: 'Premio del jurado', como: 'Lo eligen los organizadores.' },
} as const;
export type Categoria = keyof typeof CATEGORIAS;
export const ES_CATEGORIA = (x: string): x is Categoria => x in CATEGORIAS;

/** Puntos del ranking global por el concurso (solo cuentan concursos cerrados). */
export const PUNTOS_BARRIO = { participar: 1, podio: [0, 5, 3, 2] } as const;
/** Cuántos días después de cerrar la votación se sigue mostrando un concurso como el actual. */
const DIAS_RESULTADOS = 21;

export function faseDe(c: Concurso, ahora = Date.now()): Fase {
  if (ahora < Date.parse(c.construccion_hasta)) return 'construccion';
  if (ahora < Date.parse(c.votacion_hasta)) return 'votacion';
  return 'resultados';
}

export const getConcursos = cache(async () => {
  const { data } = await publicClient().from('concursos').select('*').order('construccion_hasta', { ascending: false });
  return data ?? [];
});

/** El concurso que se muestra ahora: el que está en curso o el último que cerró hace poco. */
export const getConcursoActual = cache(async () => {
  const ahora = Date.now();
  const todos = await getConcursos();
  const enCurso = todos.filter((c) => Date.parse(c.votacion_hasta) > ahora).sort((a, b) => Date.parse(a.votacion_hasta) - Date.parse(b.votacion_hasta));
  if (enCurso.length) return enCurso[0];
  const reciente = todos.filter((c) => Date.parse(c.votacion_hasta) + DIAS_RESULTADOS * 864e5 > ahora).sort((a, b) => Date.parse(b.votacion_hasta) - Date.parse(a.votacion_hasta));
  return reciente[0] ?? null;
});

export type CasaBarrio = { perfil_id: string; usuario: string; nombre: string; avatar: string | null; parcela: number; diseno: unknown };

/**
 * Las casitas que se ven en la galería: las de ahora (sin concurso o en construcción) o la copia congelada
 * del concurso (en votación y resultados). Solo de quienes aparecen en el mundo.
 */
export const getCasasBarrio = cache(async (c: Concurso | null): Promise<CasaBarrio[]> => {
  const db = publicClient();
  const congelada = c && faseDe(c) !== 'construccion';
  if (congelada && !c.congelado_en) await db.rpc('congelar_concursos');
  const { data } = congelada
    ? await db.from('concurso_casas').select('perfil_id, parcela, diseno, perfiles!inner(usuario, nombre, avatar, en_mundo)').eq('concurso_id', c.id).eq('perfiles.en_mundo', true)
    : await db.from('casas').select('perfil_id, parcela, diseno, perfiles!inner(usuario, nombre, avatar, en_mundo)').eq('perfiles.en_mundo', true);
  return (data ?? []).map((x) => ({ perfil_id: x.perfil_id, parcela: x.parcela, diseno: x.diseno, usuario: x.perfiles.usuario, nombre: x.perfiles.nombre, avatar: x.perfiles.avatar }))
    .sort((a, b) => a.parcela - b.parcela);
});

export type Resultado = { categoria: Categoria; usuario: string; nombre: string; avatar: string | null; votos: number; lugar: number };
export const getResultados = cache(async (c: Concurso): Promise<Resultado[]> => {
  const { data } = await publicClient().rpc('resultados_concurso', { p_concurso: c.id });
  return (data ?? []).filter((r) => ES_CATEGORIA(r.categoria)).map((r) => ({ ...r, categoria: r.categoria as Categoria, votos: Number(r.votos), lugar: Number(r.lugar) }));
});

export const getParticipacion = cache(async (c: Concurso) => {
  const { data } = await publicClient().rpc('participacion_concurso', { p_concurso: c.id });
  return Object.fromEntries((data ?? []).map((r) => [r.categoria, Number(r.votos)])) as Partial<Record<Categoria, number>>;
});

/**
 * Lo que cada persona logró en concursos ya cerrados: en cuántos participó y sus lugares (1–3) por categoría.
 * Para insignias, puntos y el trofeo del 3D World.
 */
export const getLogrosBarrio = cache(async () => {
  const db = publicClient();
  const ahora = new Date().toISOString();
  const [{ data: casas }, { data: podios }] = await Promise.all([
    db.from('concurso_casas').select('concurso_id, perfil_id, concursos!inner(votacion_hasta)').lt('concursos.votacion_hasta', ahora),
    db.rpc('podios_barrio'),
  ]);
  const logros = new Map<string, { concursos: number; lugares: number[]; ultimo: string | null }>();
  const de = (id: string) => { let l = logros.get(id); if (!l) logros.set(id, (l = { concursos: 0, lugares: [], ultimo: null })); return l; };
  for (const c of casas ?? []) de(c.perfil_id).concursos += 1;
  for (const p of podios ?? []) de(p.perfil_id).lugares.push(Number(p.lugar));
  // Ganadores (1.er lugar en alguna categoría) del concurso cerrado más reciente: llevan trofeo en el World.
  const cerrados = (await getConcursos()).filter((c) => c.votacion_hasta < ahora);
  const ultimo = cerrados[0]?.id;
  const conTrofeo = new Set((podios ?? []).filter((p) => p.concurso_id === ultimo && Number(p.lugar) === 1).map((p) => p.perfil_id));
  return { logros, conTrofeo };
});

export const puntosBarrio = (l: { concursos: number; lugares: number[] } | undefined) =>
  l ? l.concursos * PUNTOS_BARRIO.participar + l.lugares.reduce((s, x) => s + (PUNTOS_BARRIO.podio[x] ?? 0), 0) : 0;
