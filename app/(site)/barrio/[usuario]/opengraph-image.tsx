import { ImageResponse } from 'next/og';
import { publicClient } from '@/lib/supabase/public';
import { faseDe, getCasasBarrio, getConcursoActual } from '@/lib/barrio';
import { leerDiseno, postal } from '@/lib/mundo3d/casa';
import { png } from '@/lib/png';

/** Postal de una casita al compartir su enlace: la fachada con su jardín y, en votación, la invitación a votar. */
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Una casita de El Barrio en el Undefined 3D World';

const FONDO = '#0A070C', ROSA = '#FA39BA', CLARO = '#FFD3EE', TENUE = '#D27CC0', AMBAR = '#FFD166';

export default async function Image({ params }: { params: Promise<{ usuario: string }> }) {
  const u = (await params).usuario.toLowerCase();
  const c = await getConcursoActual();
  let casa = (await getCasasBarrio(c)).find((k) => k.usuario === u) ?? null;
  const participa = !!casa && !!c;
  if (!casa) {
    const { data } = await publicClient().from('casas').select('perfil_id, parcela, diseno, perfiles!inner(usuario, nombre, avatar, en_mundo)').eq('perfiles.usuario', u).eq('perfiles.en_mundo', true).maybeSingle();
    if (data) casa = { perfil_id: data.perfil_id, parcela: data.parcela, diseno: data.diseno, usuario: data.perfiles.usuario, nombre: data.perfiles.nombre, avatar: data.perfiles.avatar };
  }
  const votando = participa && c && faseDe(c) === 'votacion';
  const img = casa ? (() => { const p = postal(leerDiseno(casa.diseno), casa.usuario, casa.avatar); const e = Math.max(2, Math.floor(Math.min(560 / p.w, 470 / p.h))); return { src: `data:image/png;base64,${png(p.px, p.w, p.h, e).toString('base64')}`, w: p.w * e, h: p.h * e }; })() : null;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: FONDO, color: CLARO, padding: 40, fontFamily: 'monospace' }}>
        <div style={{ display: 'flex', flex: 1, border: `4px solid ${ROSA}`, flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', background: ROSA, color: FONDO, padding: '10px 22px', fontSize: 24, fontWeight: 700, letterSpacing: 3 }}>
            <span>UNDEFINED · EL BARRIO</span><span>3D WORLD</span>
          </div>
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '0 36px', gap: 40 }}>
            {img
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={img.src} width={img.w} height={img.h} alt="" style={{ border: `3px solid ${TENUE}` }} />
              : <div style={{ display: 'flex', width: 480, height: 420, border: `3px solid ${TENUE}` }} />}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 18 }}>
              <span style={{ fontSize: 26, color: TENUE, letterSpacing: 2 }}>» LA CASITA DE</span>
              <span style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.05 }}>@{casa?.usuario ?? u}</span>
              {casa && <span style={{ fontSize: 28, color: '#7AA7FF' }}>Parcela {casa.parcela + 1}</span>}
              {votando && <span style={{ fontSize: 34, color: AMBAR, fontWeight: 700, marginTop: 12 }}>¡Vota por ella en {c!.nombre}!</span>}
              {!votando && <span style={{ fontSize: 26, color: CLARO, marginTop: 12 }}>Visítala en undefinedclub.org/barrio</span>}
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
