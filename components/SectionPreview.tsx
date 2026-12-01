import { SECTIONS } from '@/lib/sections';
import { glyphImage } from '@/lib/glyphs';
import { LogoMark } from './Brand';

/** "Imagen" de cada sección que se ve en el carrusel 3D mientras gira. */
export function SectionPreview({ index }: { index: number }) {
  const s = SECTIONS[index];
  return (
    <div className="preview" style={{ '--page-bg': s.bg } as React.CSSProperties}>
      <span className="preview-num">{s.num}</span>
      <div className="preview-body">
        <div className="preview-title">
          {s.lines[0]}
          {s.lines[1] ? <><br />{s.lines[1]}</> : null}
        </div>
        {/* Pictograma ya renderizado: el filtro a lápiz en vivo es caro de pintar en 8 caras a la vez. */}
        {/* Se usa como máscara para pintarlo del color del fósforo. */}
        {s.glyph
          ? <span className="preview-glyph" style={{ WebkitMaskImage: `url(${glyphImage(s.glyph)})`, maskImage: `url(${glyphImage(s.glyph)})` }} />
          : <LogoMark size={260} color="#FA39BA" className="preview-glyph preview-glyph--logo" />}
      </div>
    </div>
  );
}
