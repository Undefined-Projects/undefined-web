import { ImageResponse } from 'next/og';
import { getPersona } from '@/lib/comunidad';
import { PALETA, TAM, esAvatar } from '@/lib/avatar';
import { INSIGNIA, type Insignia } from '@/lib/insignias';

/** Vista previa del perfil al compartir el enlace (WhatsApp, Instagram, X…): avatar de pixel, nombre e insignias. */
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Perfil en la comunidad de Undefined';

const FONDO = '#0A070C', ROSA = '#FA39BA', CLARO = '#FFD3EE', TENUE = '#D27CC0', AZUL = '#7AA7FF';

function Pixeles({ filas, color, px }: { filas: string[]; color: (ch: string) => string | null; px: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {filas.map((f, y) => (
        <div key={y} style={{ display: 'flex' }}>
          {[...f].map((ch, x) => <div key={x} style={{ width: px, height: px, background: color(ch) ?? 'transparent' }} />)}
        </div>
      ))}
    </div>
  );
}

const icono = (i: Insignia, px: number) => <Pixeles filas={i.px} px={px} color={(ch) => (ch === '#' ? i.color : ch === '+' ? i.brillo : null)} />;

export default async function Image({ params }: { params: Promise<{ usuario: string }> }) {
  const p = await getPersona((await params).usuario);
  const usuario = p?.usuario ?? (await params).usuario;
  const filasAvatar = p && esAvatar(p.avatar) ? Array.from({ length: TAM }, (_, y) => p.avatar!.slice(y * TAM, y * TAM + TAM)) : null;
  const datos = p ? [
    p.eventos ? `${p.eventos} ${p.eventos === 1 ? 'EVENTO' : 'EVENTOS'}` : null,
    p.podio ? `PODIO ${p.podio}.º` : null,
    p.retos ? `${p.retos} ${p.retos === 1 ? 'RETO' : 'RETOS'}` : null,
    `${p.insignias.length} ${p.insignias.length === 1 ? 'INSIGNIA' : 'INSIGNIAS'}`,
  ].filter(Boolean).join('  ·  ') : '';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: FONDO, color: CLARO, padding: 48, fontFamily: 'monospace' }}>
        <div style={{ display: 'flex', flex: 1, border: `4px solid ${ROSA}`, flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', background: ROSA, color: FONDO, padding: '10px 22px', fontSize: 24, fontWeight: 700, letterSpacing: 3 }}>
            <span>UNDEFINED · COMUNIDAD</span><span>PANEL USR</span>
          </div>
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '0 48px', gap: 56 }}>
            <div style={{ display: 'flex', width: 336, height: 336, border: `3px solid ${TENUE}`, alignItems: 'center', justifyContent: 'center', background: '#160d1b' }}>
              {filasAvatar
                ? <Pixeles filas={filasAvatar} px={19} color={(ch) => PALETA[parseInt(ch, 16)]} />
                : <span style={{ fontSize: 200, fontWeight: 800, color: ROSA }}>{usuario[0]?.toUpperCase()}</span>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 18 }}>
              <span style={{ fontSize: 26, color: TENUE, letterSpacing: 2 }}>» HACKER</span>
              <span style={{ fontSize: (p?.nombre.length ?? 0) > 20 ? 52 : 68, fontWeight: 800, lineHeight: 1.05, color: CLARO }}>{p?.nombre ?? `@${usuario}`}</span>
              <span style={{ fontSize: 34, color: AZUL }}>@{usuario}</span>
              {datos && <span style={{ fontSize: 24, color: ROSA, letterSpacing: 1 }}>{datos}</span>}
              {p && p.insignias.length > 0 && (
                <div style={{ display: 'flex', gap: 14, marginTop: 6 }}>
                  {p.insignias.map((id) => <div key={id} style={{ display: 'flex', padding: 6, border: `2px solid ${INSIGNIA[id].color}` }}>{icono(INSIGNIA[id], 6)}</div>)}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 22px', borderTop: `2px solid ${ROSA}`, fontSize: 22, color: TENUE }}>
            <span>undefinedclub.org/hackers/{usuario}</span><span>DEFINED YOUR UNDEFINED</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
