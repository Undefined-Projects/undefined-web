import Link from 'next/link';
import { PixelAvatar } from './PixelAvatar';
import { hace, type Suceso } from '@/lib/actividad';

/** Registro de actividad de la comunidad, estilo log de terminal. */
export function Actividad({ sucesos }: { sucesos: Suceso[] }) {
  if (!sucesos.length) return <p className="muted">Todavía no hay actividad.</p>;
  const ahora = Date.now();
  return (
    <ol className="actividad" aria-label="Actividad reciente">
      {sucesos.map((s, i) => (
        <li key={`${s.en}-${s.usuario}-${i}`}>
          <span className="actividad-cuando mono">{hace(s.en, ahora)}</span>
          <PixelAvatar avatar={s.avatar} usuario={s.usuario} size={22} round={false} />
          <span className="actividad-que">
            <Link href={`/hackers/${s.usuario}`}>@{s.usuario}</Link>{' '}
            {s.href ? <Link className="actividad-enlace" href={s.href}>{s.texto}</Link> : s.texto}
          </span>
        </li>
      ))}
    </ol>
  );
}
