'use server';
import { revalidatePath } from 'next/cache';
import { RUTAS_HWL } from '@/lib/hwl-talleres';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import { clean } from '@/lib/mail';
import { deInput } from '@/lib/hora';
import type { Database } from '@/lib/supabase/types';
import type { FormState } from './cuenta';

type E = Database['public']['Enums'];
const TIPOS: E['tipo_evento'][] = ['hackmethon', 'concurso', 'taller'];
const ESTADOS: E['estado_evento'][] = ['proxima', 'inscripciones', 'en_curso', 'finalizada'];
const MODALIDADES: E['modalidad'][] = ['equipos', 'individual'];
const CALIFICACIONES: E['calificacion'][] = ['fases_tiempo', 'puntos', 'asistencia'];
const uno = <T extends string>(lista: T[], v: unknown) => (lista as string[]).includes(String(v)) ? (v as T) : null;

/** Valores de partida según el tipo (se pueden cambiar al editar). */
const PRESETS: Record<E['tipo_evento'], { modalidad: E['modalidad']; calificacion: E['calificacion']; equipo_min: number; equipo_max: number; nombre: (n: number) => string }> = {
  hackmethon: { modalidad: 'equipos', calificacion: 'fases_tiempo', equipo_min: 3, equipo_max: 5, nombre: (n) => `HackMeThon ${n}` },
  concurso: { modalidad: 'individual', calificacion: 'puntos', equipo_min: 1, equipo_max: 1, nombre: (n) => `Mini concurso ${n}` },
  taller: { modalidad: 'individual', calificacion: 'asistencia', equipo_min: 1, equipo_max: 1, nombre: (n) => `Taller ${n}` },
};

const fechaHora = (v: FormDataEntryValue | null) => deInput(clean(v, 20));
const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const refrescar = (slug: string) => {
  for (const p of [`/admin/${slug}`, `/eventos/${slug}`, '/eventos', '/hackmethon', '/hackmethon/registro', '/hackmethon2', '/apiwars', '/apiwars/registro', '/lovecraftianmystery', '/lovecraftianmystery/registro', '/hackmybusiness', '/hackmybusiness/registro', '/comunidad', '/', ...RUTAS_HWL]) revalidatePath(p);
};

export async function crearEvento(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const tipo = uno(TIPOS, fd.get('tipo'));
  if (!tipo) return { error: 'Elige el tipo de evento.' };
  const supabase = await createClient();
  const { data: ultimo } = await supabase.from('eventos').select('numero').eq('tipo', tipo).order('numero', { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  const numero = (ultimo?.numero ?? 0) + 1;
  const p = PRESETS[tipo];
  const nombre = clean(fd.get('nombre'), 120) || p.nombre(numero);
  let slug = tipo === 'hackmethon' ? `hackmethon-${numero}` : slugify(nombre) || `${tipo}-${numero}`;
  const { data: existe } = await supabase.from('eventos').select('id').eq('slug', slug).maybeSingle();
  if (existe) slug = `${slug}-${numero}`;
  const { error } = await supabase.from('eventos').insert({
    tipo, numero, nombre, slug, modalidad: p.modalidad, calificacion: p.calificacion, equipo_min: p.equipo_min, equipo_max: p.equipo_max,
  });
  if (error) return { error: error.message };
  refrescar(slug);
  redirect(`/admin/${slug}`);
}

export async function guardarEvento(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const estado = uno(ESTADOS, fd.get('estado'));
  const modalidad = uno(MODALIDADES, fd.get('modalidad'));
  const calificacion = uno(CALIFICACIONES, fd.get('calificacion'));
  if (!estado || !modalidad || !calificacion) return { error: 'Revisa estado, modalidad y calificación.' };
  const individual = modalidad === 'individual';
  const min = individual ? 1 : Number(fd.get('equipo_min'));
  const max = individual ? 1 : Number(fd.get('equipo_max'));
  if (!individual && (!(min >= 1) || !(max >= min) || max > 20)) return { error: 'Revisa el mínimo y máximo de integrantes.' };
  const cupoN = Number(clean(fd.get('cupo'), 6));
  const supabase = await createClient();

  // Imagen opcional → Storage (bucket público "eventos").
  let imagen: string | null | undefined;
  const archivo = fd.get('imagen');
  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > 5 * 1024 * 1024) return { error: 'La imagen debe pesar menos de 5 MB.' };
    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[archivo.type];
    if (!ext) return { error: 'La imagen debe ser JPG, PNG o WebP.' };
    const ruta = `${slug}-${Date.now()}.${ext}`;
    const { error: e1 } = await supabase.storage.from('eventos').upload(ruta, archivo, { contentType: archivo.type, upsert: true });
    if (e1) return { error: `No se pudo subir la imagen: ${e1.message}` };
    imagen = supabase.storage.from('eventos').getPublicUrl(ruta).data.publicUrl;
  }
  if (fd.get('quitar_imagen') === 'on') imagen = null;

  const { error } = await supabase.from('eventos').update({
    nombre: clean(fd.get('nombre'), 120),
    descripcion: clean(fd.get('descripcion'), 4000) || null,
    sede: clean(fd.get('sede'), 160) || null,
    inicia_en: fechaHora(fd.get('inicia_en')),
    termina_en: fechaHora(fd.get('termina_en')),
    estado, modalidad, calificacion,
    equipo_min: min, equipo_max: max,
    cupo: Number.isInteger(cupoN) && cupoN > 0 ? cupoN : null,
    destacado: fd.get('destacado') === 'on',
    ...(imagen !== undefined ? { imagen } : {}),
  }).eq('slug', slug);
  if (error) return { error: error.message };
  refrescar(slug);
  return { ok: 'Evento guardado.' };
}

export async function guardarFases(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const supabase = await createClient();
  const { data: ev } = await supabase.from('eventos').select('id').eq('slug', slug).single();
  if (!ev) return { error: 'Evento no encontrado.' };
  const nombres = fd.getAll('fase').map((v) => clean(v, 80));
  const { data: actuales } = await supabase.from('fases').select('id, orden').eq('evento_id', ev.id);
  for (const [i, nombre] of nombres.entries()) {
    const orden = i + 1;
    const f = actuales?.find((a) => a.orden === orden);
    if (!nombre) { if (f) await supabase.from('fases').delete().eq('id', f.id); continue; }
    const tema = clean(fd.getAll('tema')[i], 80) || null;
    const descripcion = clean(fd.getAll('descripcion_fase')[i], 600) || null;
    const { error } = f
      ? await supabase.from('fases').update({ nombre, tema, descripcion }).eq('id', f.id)
      : await supabase.from('fases').insert({ evento_id: ev.id, orden, nombre, tema, descripcion });
    if (error) return { error: error.message };
  }
  refrescar(slug);
  return { ok: 'Fases guardadas.' };
}

/** Marca o desmarca una fase completada (ahora mismo). */
export async function alternarAvance(fd: FormData) {
  const { perfil } = await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const equipo_id = clean(fd.get('equipo'), 40);
  const fase_id = clean(fd.get('fase'), 40);
  const supabase = await createClient();
  if (fd.get('hecho') === '1') await supabase.from('avances').delete().eq('equipo_id', equipo_id).eq('fase_id', fase_id);
  else await supabase.from('avances').insert({ equipo_id, fase_id, registrado_por: perfil.id, completada_en: new Date().toISOString() });
  refrescar(slug);
}

/** Registra una fase con hora específica (capturar después o corregir). */
export async function registrarAvance(_: FormState, fd: FormData): Promise<FormState> {
  const { perfil } = await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const completada_en = fechaHora(fd.get('hora'));
  if (!completada_en) return { error: 'Indica la hora en que completaron la fase.' };
  const supabase = await createClient();
  const { error } = await supabase.from('avances').upsert({
    equipo_id: clean(fd.get('equipo'), 40), fase_id: clean(fd.get('fase'), 40), completada_en, registrado_por: perfil.id,
  });
  if (error) return { error: error.message };
  refrescar(slug);
  return { ok: 'Registrado.' };
}

/** Guarda los puntos de todos los participantes (calificación "puntos"). */
export async function guardarPuntos(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const supabase = await createClient();
  for (const [k, v] of fd.entries()) {
    if (!k.startsWith('puntos:')) continue;
    const txt = clean(v, 12).replace(',', '.');
    const puntos = txt === '' ? null : Number(txt);
    if (puntos !== null && !Number.isFinite(puntos)) return { error: `Puntaje no válido: "${txt}"` };
    const { error } = await supabase.from('equipos').update({ puntos }).eq('id', k.slice(7));
    if (error) return { error: error.message };
  }
  refrescar(slug);
  return { ok: 'Puntos guardados.' };
}

/** Marca o desmarca la asistencia de una persona (habilita su constancia). */
export async function alternarAsistencia(fd: FormData) {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const asistio = fd.get('asistio') !== '1';
  const supabase = await createClient();
  await supabase.from('miembros').update({ asistio, asistencia_en: asistio ? new Date().toISOString() : null }).eq('id', clean(fd.get('miembro'), 40));
  refrescar(slug);
}

/** Pasa a alguien de la lista "sin equipo" a un equipo. */
export async function asignarEquipo(fd: FormData) {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const supabase = await createClient();
  await supabase.rpc('asignar_equipo', { p_evento: clean(fd.get('evento'), 40), p_perfil: clean(fd.get('perfil'), 40), p_equipo: clean(fd.get('equipo'), 40) });
  refrescar(slug);
}

/** Contenido editorial del evento (JSON). */
export async function guardarContenido(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const texto = String(fd.get('contenido') ?? '').trim();
  let contenido: unknown = null;
  if (texto) {
    try { contenido = JSON.parse(texto); } catch (e) { return { error: `El JSON no es válido: ${(e as Error).message}` }; }
    if (!contenido || typeof contenido !== 'object' || Array.isArray(contenido)) return { error: 'El contenido debe ser un objeto JSON ({ … }).' };
  }
  const supabase = await createClient();
  const { error } = await supabase.from('eventos').update({ contenido: contenido as never }).eq('slug', slug);
  if (error) return { error: error.message };
  refrescar(slug);
  return { ok: 'Contenido guardado.' };
}

/** Sube fotos a la galería del evento (varias a la vez). */
export async function subirFotos(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const supabase = await createClient();
  const { data: ev } = await supabase.from('eventos').select('id').eq('slug', slug).single();
  if (!ev) return { error: 'Evento no encontrado.' };
  const archivos = fd.getAll('fotos').filter((f): f is File => f instanceof File && f.size > 0);
  if (!archivos.length) return { error: 'Elige al menos una foto.' };
  const { count } = await supabase.from('evento_fotos').select('id', { count: 'exact', head: true }).eq('evento_id', ev.id);
  let orden = count ?? 0, subidas = 0;
  for (const f of archivos) {
    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[f.type];
    if (!ext) return { error: `${f.name}: solo JPG, PNG o WebP.` };
    if (f.size > 5 * 1024 * 1024) return { error: `${f.name}: pesa más de 5 MB.` };
    const ruta = `${slug}/galeria/${Date.now()}-${subidas}.${ext}`;
    const { error: e1 } = await supabase.storage.from('eventos').upload(ruta, f, { contentType: f.type });
    if (e1) return { error: `No se pudo subir ${f.name}: ${e1.message}` };
    const url = supabase.storage.from('eventos').getPublicUrl(ruta).data.publicUrl;
    await supabase.from('evento_fotos').insert({ evento_id: ev.id, url, ruta, orden: orden++ });
    subidas++;
  }
  refrescar(slug);
  return { ok: `${subidas} ${subidas === 1 ? 'foto subida' : 'fotos subidas'}.` };
}

export async function editarFoto(fd: FormData) {
  await requireAdmin();
  const slug = clean(fd.get('slug'), 60);
  const id = clean(fd.get('foto'), 40);
  const supabase = await createClient();
  if (fd.get('borrar') === '1') {
    const { data: f } = await supabase.from('evento_fotos').delete().eq('id', id).select('ruta').single();
    if (f?.ruta) await supabase.storage.from('eventos').remove([f.ruta]);
  } else {
    await supabase.from('evento_fotos').update({ pie: clean(fd.get('pie'), 200) || null }).eq('id', id);
  }
  refrescar(slug);
}
