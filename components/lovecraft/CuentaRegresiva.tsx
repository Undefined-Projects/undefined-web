'use client';

import { useEffect, useState } from 'react';

const dos = (n: number) => String(n).padStart(2, '0');

/** Cuenta regresiva hasta `meta` (ISO con zona). Se pinta en el cliente para no desfasar la hora del servidor. */
export function CuentaRegresiva({ meta, aviso }: { meta: string; aviso: string }) {
  const [s, setS] = useState<number | null>(null);
  useEffect(() => {
    const fin = Date.parse(meta);
    const tic = () => setS(Math.max(0, Math.floor((fin - Date.now()) / 1000)));
    tic();
    const id = window.setInterval(tic, 1000);
    return () => clearInterval(id);
  }, [meta]);

  if (s === 0) return <p className="alm-cd-n"><span>{aviso}</span></p>;
  const partes: [string, string][] = s === null
    ? [['---', 'DÍAS'], ['--', 'HORAS'], ['--', 'MIN'], ['--', 'SEG']]
    : [[String(Math.floor(s / 86400)), 'DÍAS'], [dos(Math.floor((s % 86400) / 3600)), 'HORAS'], [dos(Math.floor((s % 3600) / 60)), 'MIN'], [dos(s % 60), 'SEG']];
  return (
    <p className="alm-cd-n" role="timer" aria-live="off">
      {partes.map(([v, l]) => <span key={l}>{v}<small>{l}</small></span>)}
    </p>
  );
}
