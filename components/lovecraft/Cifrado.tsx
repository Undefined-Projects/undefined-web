'use client';

import { useState } from 'react';

const rotar = (s: string, k: number) =>
  s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + k + 26) % 26) + b); });

/** Mensaje en cifrado César (desplazamiento 3) con un botón para descifrarlo y volver a cifrarlo. */
export function Cifrado({ claro }: { claro: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="alm-cifra" aria-live="polite">
      <span>{abierto ? claro : rotar(claro, 3)}</span>
      <button type="button" onClick={() => setAbierto((a) => !a)}>{abierto ? 'VOLVER A CIFRAR' : 'DESCIFRAR (DESPLAZAMIENTO 3)'}</button>
    </div>
  );
}
