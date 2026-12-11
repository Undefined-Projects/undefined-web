'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type Cat = { id: string; nombre: string; como: string };

/**
 * Botones para votar por una casita: un voto por categoría (votar aquí mueve tu voto de esa categoría a esta casa).
 * `mios`: por categoría, el @usuario por el que ya votaste.
 */
export function Votar({ concurso, casa, categorias, mios, sesion, propia, admin }: {
  concurso: string; casa: string; categorias: Cat[]; mios: Record<string, string>; sesion: boolean; propia: boolean; admin: boolean;
}) {
  const [votos, setVotos] = useState(mios);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  if (!sesion) return <p className="muted"><Link href={`/entrar?next=/barrio/${casa}`}>Entra a tu cuenta</Link> para votar por esta casita.</p>;
  if (propia) return <p className="muted">Es tu casita: no puedes votar por ella, pero sí compartirla para que voten por ti.</p>;

  const votar = async (cat: string) => {
    setOcupado(cat); setError(null);
    const db = createClient();
    const quitar = votos[cat] === casa;
    const { error } = quitar ? await db.rpc('quitar_voto', { p_concurso: concurso, p_categoria: cat }) : await db.rpc('votar_casa', { p_concurso: concurso, p_categoria: cat, p_casa: casa });
    setOcupado(null);
    if (error) return setError(error.message);
    setVotos((v) => { const n = { ...v }; if (quitar) delete n[cat]; else n[cat] = casa; return n; });
    router.refresh();
  };
  return (
    <div className="votar">
      <ul className="votar-lista">
        {categorias.filter((c) => c.id !== 'jurado' || admin).map((c) => {
          const aqui = votos[c.id] === casa, otra = votos[c.id] && !aqui ? votos[c.id] : null;
          return (
            <li key={c.id}>
              <div><strong>{c.nombre}</strong><span className="muted">{otra ? `Tu voto está en @${otra}. Votar aquí lo cambia.` : c.como}</span></div>
              <button type="button" className={`btn ${aqui ? 'btn--accent' : 'btn--outline-light'} btn--sm`} aria-pressed={aqui} disabled={ocupado !== null} onClick={() => votar(c.id)}>
                {ocupado === c.id ? '…' : aqui ? 'Votaste ✓' : 'Votar'}
              </button>
            </li>
          );
        })}
      </ul>
      <p className={`form-status${error ? ' form-status--error' : ''}`} role="status">{error}</p>
    </div>
  );
}
