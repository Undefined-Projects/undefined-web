'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/auth';
import { clean, isEmail } from '@/lib/mail';

export type FormState = { error?: string; ok?: string } | undefined;

const USUARIO = /^[a-z0-9_-]{3,24}$/;

/** Traduce los errores de Supabase/Postgres a mensajes para el visitante. */
function msg(e: { message?: string; code?: string } | null | undefined, fallback = 'Algo salió mal. Intenta de nuevo.') {
  const m = e?.message ?? '';
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/already registered|already been registered/i.test(m)) return 'Ya existe una cuenta con ese correo.';
  if (/Password should be/i.test(m)) return 'La contraseña debe tener al menos 8 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar.';
  if (e?.code === '23505' || /duplicate key/i.test(m)) return 'Ese nombre de usuario ya está ocupado.';
  if (/rate limit/i.test(m)) return 'Demasiados intentos. Espera un momento.';
  return m && !/^[A-Z_]+$/.test(m) ? m : fallback;
}

export async function entrar(_: FormState, fd: FormData): Promise<FormState> {
  const correo = clean(fd.get('correo'), 200).toLowerCase();
  const password = String(fd.get('password') ?? '');
  if (!isEmail(correo) || !password) return { error: 'Escribe tu correo y contraseña.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password });
  if (error) return { error: msg(error) };
  redirect(safeNext(fd.get('next')));
}

/** Origen público del sitio (https://undefinedclub.org en producción), para los enlaces de los correos. */
async function origen() {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  return `${h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')}://${host}`;
}

export async function registrar(_: FormState, fd: FormData): Promise<FormState> {
  const nombre = clean(fd.get('nombre'), 80);
  const usuario = clean(fd.get('usuario'), 24).toLowerCase().replace(/^@/, '');
  const correo = clean(fd.get('correo'), 200).toLowerCase();
  const password = String(fd.get('password') ?? '');
  if (!nombre) return { error: 'Escribe tu nombre.' };
  if (!USUARIO.test(usuario)) return { error: 'El usuario debe tener de 3 a 24 caracteres: letras minúsculas, números, - o _.' };
  if (!isEmail(correo)) return { error: 'Escribe un correo válido.' };
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' };

  const supabase = await createClient();
  const { data: ocupado } = await supabase.from('perfiles').select('id').eq('usuario', usuario).maybeSingle();
  if (ocupado) return { error: 'Ese nombre de usuario ya está ocupado.' };

  const { data, error } = await supabase.auth.signUp({
    email: correo,
    password,
    options: {
      data: { nombre, usuario },
      // Si el proyecto pide confirmar el correo, el enlace regresa aquí (app/auth/confirmar) y deja la sesión iniciada.
      emailRedirectTo: `${await origen()}/auth/confirmar?next=${encodeURIComponent(safeNext(fd.get('next')))}`,
    },
  });
  if (error) return { error: msg(error) };
  // Si el proyecto pide confirmar el correo, no hay sesión todavía.
  if (!data.session) return { ok: 'Te enviamos un correo para confirmar tu cuenta.' };
  redirect(safeNext(fd.get('next')));
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

export async function actualizarPerfil(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Tu sesión expiró. Vuelve a entrar.' };
  const usuario = clean(fd.get('usuario'), 24).toLowerCase().replace(/^@/, '');
  const github = clean(fd.get('github'), 39).replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, '');
  const datos = {
    nombre: clean(fd.get('nombre'), 80),
    usuario,
    github: github || null,
    ciudad: clean(fd.get('ciudad'), 60) || null,
    bio: clean(fd.get('bio'), 280) || null,
    // Intereses (etiquetas): sin repetidos, de 2 a 24 caracteres, máximo 12.
    intereses: fd.getAll('intereses').map((v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 24))
      .filter((v, i, a) => v.length >= 2 && a.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i).slice(0, 12),
    en_mundo: fd.get('en_mundo') === 'on',
  };
  if (!datos.nombre) return { error: 'Escribe tu nombre.' };
  if (!USUARIO.test(usuario)) return { error: 'El usuario debe tener de 3 a 24 caracteres: letras minúsculas, números, - o _.' };
  if (datos.github && !/^[A-Za-z0-9-]{1,39}$/.test(datos.github)) return { error: 'Ese usuario de GitHub no parece válido.' };
  const { error } = await supabase.from('perfiles').update(datos).eq('id', user.id);
  if (error) return { error: msg(error) };
  revalidatePath('/cuenta');
  revalidatePath('/comunidad');
  revalidatePath(`/hackers/${usuario}`);
  return { ok: 'Perfil guardado.' };
}

const GENEROS = ['hombre', 'mujer', 'otro', 'prefiero_no_decir'] as const;
const OCUPACIONES = ['estudia', 'trabaja', 'ambos', 'ninguna'] as const;
const PERIODOS = ['semestre', 'cuatrimestre', 'trimestre'] as const;
const CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z\d]\d$/;
const uno = <T extends string>(lista: readonly T[], v: string) => (lista as readonly string[]).includes(v) ? (v as T) : null;

/** Datos personales privados (solo los ven la persona y los organizadores). */
export async function guardarDatos(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Tu sesión expiró. Vuelve a entrar.' };

  const nombre_completo = clean(fd.get('nombre_completo'), 120).replace(/\s+/g, ' ');
  const nacimiento = clean(fd.get('nacimiento'), 10);
  const curp = clean(fd.get('curp'), 18).toUpperCase().replace(/\s/g, '');
  const codigo_postal = clean(fd.get('codigo_postal'), 10).replace(/\D/g, '');
  const telefono = clean(fd.get('telefono'), 20).replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '');
  const correo_contacto = clean(fd.get('correo_contacto'), 200).toLowerCase();
  const genero = uno(GENEROS, clean(fd.get('genero'), 20));
  const ocupacion = uno(OCUPACIONES, clean(fd.get('ocupacion'), 20));
  const estudia = ocupacion === 'estudia' || ocupacion === 'ambos';
  const periodo_tipo = estudia ? uno(PERIODOS, clean(fd.get('periodo_tipo'), 20)) : null;
  const periodoN = Number(clean(fd.get('periodo'), 2));
  const periodo = periodo_tipo && Number.isInteger(periodoN) && periodoN >= 1 && periodoN <= 20 ? periodoN : null;

  if (nombre_completo.split(' ').length < 2) return { error: 'Escribe tu nombre completo (nombre y apellidos).' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nacimiento)) return { error: 'Indica tu fecha de nacimiento.' };
  if (!CURP.test(curp)) return { error: 'La CURP no es válida: son 18 caracteres, como la de tu acta o INE.' };
  if (curp.slice(4, 10) !== nacimiento.slice(2).replaceAll('-', '')) return { error: 'La fecha de tu CURP no coincide con tu fecha de nacimiento.' };
  if (!/^\d{5}$/.test(codigo_postal)) return { error: 'El código postal debe tener 5 dígitos.' };
  if (!/^\d{10}$/.test(telefono)) return { error: 'El teléfono debe tener 10 dígitos.' };
  if (!isEmail(correo_contacto)) return { error: 'Escribe un correo de contacto válido.' };
  if (!genero) return { error: 'Selecciona una opción de género.' };
  if (!ocupacion) return { error: 'Indica si estudias, trabajas, ambos o ninguna.' };
  if (estudia && !clean(fd.get('escuela'), 160)) return { error: 'Escribe tu escuela.' };
  if (periodo_tipo && !periodo) return { error: `Indica en qué ${periodo_tipo} vas (1 a 20).` };
  if (fd.get('privacidad') !== 'on') return { error: 'Necesitamos que aceptes el aviso de privacidad.' };
  const hoy = new Date(), n = new Date(nacimiento + 'T00:00:00');
  const menor = new Date(n.getFullYear() + 18, n.getMonth(), n.getDate()) > hoy;
  const tutor_autoriza = menor && fd.get('tutor') === 'on';
  if (menor && !tutor_autoriza) return { error: 'Eres menor de edad: confirma que tu madre, padre o tutor autoriza tu participación.' };

  const { error } = await supabase.from('datos_personales').upsert({
    perfil_id: user.id,
    nombre_completo, nacimiento, curp, codigo_postal, telefono, correo_contacto, genero, ocupacion,
    escuela: estudia ? clean(fd.get('escuela'), 160) : null,
    periodo_tipo, periodo,
    carrera: estudia ? clean(fd.get('carrera'), 160) || null : null,
    tutor_autoriza,
    actualizado_en: new Date().toISOString(),
  });
  if (error) {
    if (error.code === '23505') return { error: 'Esa CURP ya está registrada en otra cuenta.' };
    return { error: msg(error) };
  }
  revalidatePath('/cuenta');
  return { ok: 'Datos guardados.' };
}

/** Guarda el avatar 16×16 (o lo quita si viene vacío / todo transparente). */
export async function guardarAvatar(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Tu sesión expiró. Vuelve a entrar.' };
  const avatar = String(fd.get('avatar') ?? '').toLowerCase();
  if (avatar && !/^[0-9a-f]{256}$/.test(avatar)) return { error: 'El avatar no es válido.' };
  const vacio = !avatar || /^0+$/.test(avatar);
  const { error } = await supabase.from('perfiles').update({ avatar: vacio ? null : avatar }).eq('id', user.id);
  if (error) return { error: msg(error) };
  revalidatePath('/cuenta');
  revalidatePath('/comunidad');
  return { ok: vacio ? 'Avatar quitado.' : '¡Avatar guardado!' };
}
