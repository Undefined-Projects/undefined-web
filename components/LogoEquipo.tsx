import { trazosPixel } from '@/lib/pixeles';
/**
 * Logo de equipo del HackMeThon: 16×16, 256 caracteres 0–7 (0 = vacío), con la paleta del registro original
 * (undefinedclub.org/hackmethon, config.js → LOGO.paleta). No es la misma paleta que los avatares de persona.
 */
export const LOGO_PALETA = [null, '#fa39ba', '#ffd3ee', '#b0559b', '#a32198', '#4f86ee', '#21498e', '#3ddc97'] as const;
export const esLogo = (v: unknown): v is string => typeof v === 'string' && v.length === 256 && /^[0-7]+$/.test(v);

export function LogoEquipo({ logo, nombre, size = 40 }: { logo: string | null | undefined; nombre: string; size?: number }) {
  if (!esLogo(logo)) {
    return <span className="logo-equipo logo-equipo--vacio" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{nombre.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase()}</span>;
  }
  const trazos = trazosPixel(logo, LOGO_PALETA, 16, 8);
  return (
    <svg className="logo-equipo" width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label={`Logo de ${nombre}`}>
      {trazos.map((t) => <path key={t.color} d={t.d} fill={t.color} />)}
    </svg>
  );
}
