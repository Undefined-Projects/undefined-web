import { INSIGNIA, INSIGNIAS, type IdInsignia, type Insignia } from '@/lib/insignias';

/** Pixel art 8×8 de una insignia, como SVG nítido. `apagada` la pinta en gris (aún no se gana). */
export function IconoInsignia({ ins, size = 24, apagada = false }: { ins: Insignia; size?: number; apagada?: boolean }) {
  const rects: { x: number; y: number; c: string }[] = [];
  ins.px.forEach((fila, y) => [...fila].forEach((ch, x) => {
    if (ch === '#') rects.push({ x, y, c: apagada ? '#4a3a52' : ins.color });
    else if (ch === '+') rects.push({ x, y, c: apagada ? '#5d4a66' : ins.brillo });
  }));
  return (
    <svg className="insignia-icono" width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      {rects.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={1} height={1} fill={r.c} />)}
    </svg>
  );
}

/** Las insignias ganadas y, si `todas`, también las que faltan (apagadas), con cómo se gana cada una. */
export function TableroInsignias({ ganadas, todas = false }: { ganadas: IdInsignia[]; todas?: boolean }) {
  const lista = todas ? INSIGNIAS : INSIGNIAS.filter((i) => ganadas.includes(i.id));
  return (
    <ul className="insignias">
      {lista.map((i) => {
        const tiene = ganadas.includes(i.id);
        return (
          <li key={i.id} className={`insignia${tiene ? '' : ' insignia--apagada'}`}>
            <IconoInsignia ins={i} size={32} apagada={!tiene} />
            <span><strong>{i.nombre}</strong><small>{i.como}</small></span>
          </li>
        );
      })}
    </ul>
  );
}

/** Fila compacta de iconos (para tarjetas y el mapa). */
export function FilaInsignias({ ids, size = 16 }: { ids: IdInsignia[]; size?: number }) {
  if (!ids.length) return null;
  return (
    <span className="insignias-fila" aria-label={`Insignias: ${ids.map((id) => INSIGNIA[id].nombre).join(', ')}`}>
      {ids.map((id) => <span key={id} title={INSIGNIA[id].nombre}><IconoInsignia ins={INSIGNIA[id]} size={size} /></span>)}
    </span>
  );
}
