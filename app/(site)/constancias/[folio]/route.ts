import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { createClient } from '@/lib/supabase/server';
import { TIPOS } from '@/lib/eventos';
import { fechaCorta } from '@/lib/hora';

const ROSA = rgb(0.98, 0.22, 0.73);
const TINTA = rgb(0.04, 0.03, 0.05);
const GRIS = rgb(0.35, 0.3, 0.38);
const AZUL = rgb(0.13, 0.29, 0.56);

/** Constancia de asistencia en PDF. Solo la puede bajar la persona (o un organizador) y solo si asistió. */
export async function GET(req: Request, { params }: { params: Promise<{ folio: string }> }) {
  const { folio } = await params;
  if (!/^[0-9a-f-]{36}$/.test(folio)) return new Response('Folio no válido', { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.redirect(new URL(`/entrar?next=/cuenta`, req.url));

  const { data: m } = await supabase.from('miembros')
    .select('id, perfil_id, asistio, asistencia_en, perfil:perfiles(nombre, usuario), evento:eventos(nombre, tipo, inicia_en, sede)')
    .eq('id', folio).maybeSingle();
  const { data: yo } = await supabase.from('perfiles').select('es_admin').eq('id', user.id).single();
  if (!m || (m.perfil_id !== user.id && !yo?.es_admin)) return new Response('No encontrada', { status: 404 });
  if (!m.asistio) return new Response('La asistencia aún no está registrada', { status: 403 });
  const { data: datos } = await supabase.from('datos_personales').select('nombre_completo').eq('perfil_id', m.perfil_id!).maybeSingle();
  const nombre = datos?.nombre_completo ?? m.perfil?.nombre ?? '';
  const ev = m.evento!;

  // ── PDF horizontal tamaño carta ──
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Constancia · ${ev.nombre}`);
  pdf.setAuthor('Undefined');
  const page = pdf.addPage([792, 612]);
  const { width: W, height: H } = page.getSize();
  const mono = await pdf.embedFont(StandardFonts.CourierBold);
  const monoR = await pdf.embedFont(StandardFonts.Courier);
  const sans = await pdf.embedFont(StandardFonts.HelveticaBold);
  const sansR = await pdf.embedFont(StandardFonts.Helvetica);
  const centro = (t: string, y: number, f: typeof sans, s: number, c = TINTA) =>
    page.drawText(t, { x: (W - f.widthOfTextAtSize(t, s)) / 2, y, size: s, font: f, color: c });
  // Ajusta el tamaño para que el texto quepa en el ancho.
  const cabe = (t: string, f: typeof sans, s: number, max: number) => { while (s > 12 && f.widthOfTextAtSize(t, s) > max) s -= 1; return s; };

  // Marco y barra superior estilo panel
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: ROSA, borderWidth: 3 });
  page.drawRectangle({ x: 28, y: H - 64, width: W - 56, height: 36, color: ROSA });
  for (let y = H - 62; y < H - 28; y += 3) page.drawLine({ start: { x: 28, y }, end: { x: W - 28, y }, thickness: 0.6, color: rgb(0.8, 0.15, 0.58) });
  page.drawText(`UNDEFINED.SYS  ·  CONSTANCIA DE ${ev.tipo === 'taller' ? 'ASISTENCIA' : 'PARTICIPACIÓN'}`, { x: 48, y: H - 51, size: 12, font: mono, color: TINTA });
  page.drawText(`FOLIO ${m.id.slice(0, 8).toUpperCase()}`, { x: W - 48 - mono.widthOfTextAtSize(`FOLIO ${m.id.slice(0, 8).toUpperCase()}`, 12), y: H - 51, size: 12, font: mono, color: TINTA });

  centro('Undefined otorga la presente constancia a', H - 150, sansR, 15, GRIS);
  const sn = cabe(nombre.toUpperCase(), sans, 34, W - 140);
  centro(nombre.toUpperCase(), H - 205, sans, sn, TINTA);
  page.drawLine({ start: { x: 140, y: H - 222 }, end: { x: W - 140, y: H - 222 }, thickness: 1.5, color: ROSA });
  centro(ev.tipo === 'taller' ? 'por su asistencia al taller' : `por su participación en ${ev.tipo === 'hackmethon' ? 'el' : 'el concurso'}`, H - 262, sansR, 15, GRIS);
  const se = cabe(ev.nombre, mono, 26, W - 140);
  centro(ev.nombre, H - 305, mono, se, ROSA);
  const lugar = [fechaCorta(ev.inicia_en ?? m.asistencia_en), ev.sede].filter(Boolean).join(' · ');
  if (lugar) centro(lugar, H - 340, sansR, 13, GRIS);
  centro(`${TIPOS[ev.tipo]} · Chihuahua, México`, H - 362, monoR, 11, GRIS);

  // Firma y verificación
  page.drawLine({ start: { x: W / 2 - 120, y: 150 }, end: { x: W / 2 + 120, y: 150 }, thickness: 1, color: TINTA });
  centro('Comité organizador · Undefined', 134, sansR, 11, GRIS);
  const url = `${new URL(req.url).origin}/verificar/${m.id}`;
  centro('Verifica esta constancia en:', 82, sansR, 9, GRIS);
  centro(url, 68, monoR, 9, AZUL);

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="constancia-${m.perfil?.usuario ?? 'undefined'}-${m.id.slice(0, 8)}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
