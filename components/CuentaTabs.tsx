import Link from 'next/link';

/** Pestañas de "Tu cuenta": datos y perfil, y el editor de la casita. */
export function CuentaTabs({ actual }: { actual: 'cuenta' | 'casita' }) {
  const tabs = [['cuenta', '/cuenta', 'Perfil y datos'], ['casita', '/cuenta/casita', 'Mi casita']] as const;
  return (
    <nav className="cuenta-tabs" aria-label="Secciones de tu cuenta">
      {tabs.map(([k, href, n]) => <Link key={k} href={href} aria-current={actual === k ? 'page' : undefined}>{n}</Link>)}
    </nav>
  );
}
