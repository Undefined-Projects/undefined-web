import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const GENERO = { hombre: 'Hombre', mujer: 'Mujer', otro: 'Otro', prefiero_no_decir: 'Prefiero no decir' } as const;
const OCUPACION = { estudia: 'Estudia', trabaja: 'Trabaja', ambos: 'Ambos', ninguna: 'Ninguna' } as const;

const celda = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Evita que Excel interprete fórmulas y escapa comillas.
  const seguro = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

const edad = (nac: string) => {
  const n = new Date(nac), h = new Date();
  return h.getFullYear() - n.getFullYear() - (h < new Date(h.getFullYear(), n.getMonth(), n.getDate()) ? 1 : 0);
};

/** Participantes de una edición con sus datos personales, en CSV (abre directo en Excel). */
export async function GET(_: Request, { params }: { params: Promise<{ evento: string }> }) {
  await requireAdmin();
  const { evento } = await params;
  const supabase = await createClient();
  const { data: ed } = await supabase.from('eventos').select('id, slug').eq('slug', evento).single();
  if (!ed) return new Response('Evento no encontrado', { status: 404 });

  const { data: miembros } = await supabase.from('miembros')
    .select('id, capitan, nombre, perfil_id, asistio, equipo:equipos(nombre), perfil:perfiles(usuario, nombre)')
    .eq('evento_id', ed.id).order('equipo_id');
  const ids = (miembros ?? []).map((m) => m.perfil_id).filter((x): x is string => !!x);
  const { data: datos } = ids.length ? await supabase.from('datos_personales').select('*').in('perfil_id', ids) : { data: [] };

  const filas = [[
    'Folio', 'Equipo', 'Capitán', 'Asistió', 'Usuario', 'Nombre completo', 'Nacimiento', 'Edad', 'CURP', 'Código postal', 'Teléfono',
    'Correo de contacto', 'Género', 'Ocupación', 'Escuela', 'Periodo', 'Carrera',
  ]];
  for (const m of miembros ?? []) {
    const d = datos?.find((x) => x.perfil_id === m.perfil_id);
    filas.push([
      m.id.slice(0, 8).toUpperCase(), m.equipo?.nombre ?? '', m.capitan ? 'Sí' : '', m.asistio ? 'Sí' : '', m.perfil?.usuario ?? '', d?.nombre_completo ?? m.perfil?.nombre ?? m.nombre ?? '',
      d?.nacimiento ?? '', d ? String(edad(d.nacimiento)) : '', d?.curp ?? '', d?.codigo_postal ?? '', d?.telefono ?? '',
      d?.correo_contacto ?? '', d ? GENERO[d.genero] : '', d ? OCUPACION[d.ocupacion] : '', d?.escuela ?? '',
      d?.periodo ? `${d.periodo}.º ${d.periodo_tipo}` : '', d?.carrera ?? '',
    ]);
  }
  const csv = '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="participantes-${ed.slug}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
