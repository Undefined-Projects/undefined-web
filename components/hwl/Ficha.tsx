import type { ReactNode } from 'react';

const POR_DEFINIR = 'Por definir';

/** Ficha de un taller de Hardware Labs. Un valor null se muestra como "por definir". */
export function Ficha({ codigo, filas, lista, children }: {
  codigo: string; filas: [string, string | null][]; lista: string[]; children?: ReactNode;
}) {
  return (
    <div className="hwl-ficha">
      <div className="hwl-ficha-top"><span>Hoja de datos</span><span>{codigo}</span></div>
      <dl>
        {filas.map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}>
            <dt>{k}</dt><dd className={v ? undefined : 'tbd'}>{v ?? POR_DEFINIR}</dd>
          </div>
        ))}
      </dl>
      <ul>{lista.map((l) => <li key={l}>{l}</li>)}</ul>
      {children}
    </div>
  );
}
