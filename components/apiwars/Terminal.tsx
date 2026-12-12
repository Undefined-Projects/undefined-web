'use client';

import { useEffect, useRef, useState } from 'react';

/** Una línea de la terminal: fragmentos [clase de color, texto] y la velocidad de tecleo (ms por paso). */
export type Linea = { partes: [string, string][]; ms: number };

/**
 * Terminal que teclea una petición de ejemplo y su respuesta cuando aparece en pantalla.
 * Sin animaciones (prefers-reduced-motion) o sin IntersectionObserver muestra todo de una vez.
 */
export function Terminal({ lineas, etiqueta }: { lineas: Linea[]; etiqueta: string }) {
  const pre = useRef<HTMLPreElement>(null);
  const [n, setN] = useState(Number.MAX_SAFE_INTEGER); // caracteres visibles (todo, hasta que empiece a teclear)

  useEffect(() => {
    const el = pre.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    setN(0);
    let timer = 0, visto = false;
    const ob = new IntersectionObserver((es) => {
      if (!es[0]?.isIntersecting || visto) return;
      visto = true;
      ob.disconnect();
      let i = 0, linea = 0, dentro = 0;
      const paso = () => {
        const l = lineas[linea];
        if (!l) return;
        const largo = l.partes.reduce((a, [, t]) => a + t.length, 0);
        const k = Math.min(2, largo - dentro);
        dentro += k; i += k;
        let espera = l.ms;
        if (dentro >= largo) { i += 1; linea += 1; dentro = 0; espera = linea === 3 ? 500 : 90; }
        setN(i);
        timer = window.setTimeout(paso, espera);
      };
      paso();
    }, { threshold: 0.4 });
    ob.observe(el);
    return () => { ob.disconnect(); clearTimeout(timer); };
  }, [lineas]);

  // Recorta el texto a los primeros n caracteres conservando los colores
  let resto = n;
  const salida = lineas.map((l, li) => {
    if (resto <= 0) return null;
    const frag = l.partes.map(([cls, txt], pi) => {
      if (resto <= 0) return null;
      const vis = txt.slice(0, resto);
      resto -= txt.length;
      return <span key={pi} className={cls || undefined}>{vis}</span>;
    });
    resto -= 1;
    return <span key={li}>{frag}{'\n'}</span>;
  });

  return (
    <pre ref={pre} className="apw-tout" aria-label={etiqueta}>
      {salida}
      {n !== Number.MAX_SAFE_INTEGER && <span className="apw-cur" />}
    </pre>
  );
}
