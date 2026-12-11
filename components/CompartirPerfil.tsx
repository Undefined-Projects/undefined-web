'use client';
import { useState } from 'react';

/** Comparte el enlace de un perfil: menú nativo del teléfono si existe; si no, copia el enlace. */
export function CompartirPerfil({ usuario, nombre, propio = false, className = 'btn btn--accent', ruta, texto: textoPropio, etiqueta }: {
  usuario: string; nombre: string; propio?: boolean; className?: string; ruta?: string; texto?: string; etiqueta?: string;
}) {
  const [aviso, setAviso] = useState('');
  const compartir = async () => {
    const url = `${location.origin}${ruta ?? `/hackers/${usuario}`}`;
    const texto = textoPropio ?? (propio ? 'Este es mi perfil en la comunidad de Undefined' : `${nombre} en la comunidad de Undefined`);
    try {
      if (navigator.share) { await navigator.share({ title: `${nombre} (@${usuario})`, text: texto, url }); return; }
      await navigator.clipboard.writeText(url);
      setAviso('¡Enlace copiado!');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setAviso(url);
    }
    setTimeout(() => setAviso(''), 4000);
  };
  return (
    <span className="compartir">
      <button type="button" className={className} onClick={compartir}>{etiqueta ?? (propio ? 'Compartir mi perfil' : 'Compartir perfil')} ↗</button>
      <span className="mono compartir-aviso" role="status">{aviso}</span>
    </span>
  );
}
