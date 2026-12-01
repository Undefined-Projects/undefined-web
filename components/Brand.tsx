import type { CSSProperties } from 'react';
import type { GlyphName } from '@/lib/sections';
import { placeholderBg } from '@/lib/sections';
import { GLYPHS, PENCIL_FILTER } from '@/lib/glyphs';

/** Isotipo de Undefined (recuadro con punto y escalón). */
export function LogoMark({ size = 32, color = '#FFFFFF', className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg className={className} width={size} height={(size * 390) / 430} viewBox="0 0 430 390" fill={color} aria-hidden="true">
      <rect x="3" y="2" width="377" height="28" />
      <rect x="3" y="2" width="27" height="303" />
      <rect x="398" y="107" width="28" height="225" />
      <rect x="278" y="304" width="148" height="28" />
      <rect x="278" y="304" width="27" height="80" />
      <rect x="55" y="356" width="250" height="28" />
      <circle cx="214" cy="182" r="21" />
    </svg>
  );
}

/** Pictograma a lápiz de cada sección. Usa el filtro #uc-pencil definido en <PencilDefs/>. */
export function Glyph({ name, size = 92, color = 'currentColor', className }: { name: GlyphName; size?: number; color?: string; className?: string }) {
  const g = GLYPHS[name];
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 96 96" fill={color} aria-hidden="true">
      <g filter="url(#uc-pencil)">
        <path d={g.d} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d={g.d} transform="translate(1.6 -1.2) rotate(0.8 48 48)" fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        {g.dots.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />)}
      </g>
    </svg>
  );
}

export function PencilDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="uc-pencil" {...PENCIL_FILTER.attrs}>
          {PENCIL_FILTER.steps.map(([Tag, props], i) => <Tag key={i} {...props} />)}
        </filter>
      </defs>
    </svg>
  );
}

/** Grano de papel sobre toda la pantalla (mosaico pregenerado con scripts/grain.mjs). */
export function Grain() {
  return <div className="grain" aria-hidden="true" />;
}

/** Fondo líquido animado (manchas de color difuminadas). */
export function Liquid({ intense = false, paused = false }: { intense?: boolean; paused?: boolean }) {
  return (
    <div className={`liquid${intense ? ' liquid--intense' : ''}`} data-paused={paused || undefined} aria-hidden="true">
      <span className="blob b1" /><span className="blob b3" /><span className="blob b2" /><span className="blob b4" /><span className="blob b5" />
    </div>
  );
}

/** Imagen del CMS o un degradado de marcador si todavía no hay foto. */
export function Media({ src, alt, seed = 1, label = 'imagen', className, style }: { src?: string | null; alt: string; seed?: number; label?: string; className?: string; style?: CSSProperties }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`media ${className ?? ''}`} src={src} alt={alt} loading="lazy" style={style} />;
  }
  return (
    <div className={`media media--ph ${className ?? ''}`} style={{ background: placeholderBg(seed), ...style }} role="img" aria-label={alt}>
      <span>[{label}]</span>
    </div>
  );
}
