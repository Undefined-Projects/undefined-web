'use client';

import { useState } from 'react';

/** Botón para copiar la clave del equipo y compartirla. */
export function CopiarClave({ clave }: { clave: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="hm3-boton hm3-boton--2"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(clave);
          setOk(true);
          setTimeout(() => setOk(false), 2000);
        } catch {
          setOk(false);
        }
      }}
    >
      {ok ? 'COPIADA' : 'COPIAR CLAVE'}
    </button>
  );
}
