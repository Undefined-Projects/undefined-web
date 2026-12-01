import { PALETA, TAM, esAvatar } from '@/lib/avatar';
import { trazosPixel } from '@/lib/pixeles';

/** Dibuja un avatar 16×16 como SVG nítido. Si no hay avatar, muestra la inicial. */
export function PixelAvatar({ avatar, usuario, size = 48, round = true, className = '' }: {
  avatar: string | null | undefined; usuario: string; size?: number; round?: boolean; className?: string;
}) {
  const cls = `pixel-avatar${round ? ' pixel-avatar--round' : ''} ${className}`;
  if (!esAvatar(avatar)) {
    return <span className={`${cls} pixel-avatar--vacio`} style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">{usuario[0]?.toUpperCase()}</span>;
  }
  const trazos = trazosPixel(avatar, PALETA, TAM, 16);
  return (
    <svg className={cls} width={size} height={size} viewBox={`0 0 ${TAM} ${TAM}`} shapeRendering="crispEdges" role="img" aria-label={`Avatar de @${usuario}`}>
      {trazos.map((t) => <path key={t.color} d={t.d} fill={t.color} />)}
    </svg>
  );
}
