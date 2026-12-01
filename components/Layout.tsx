import type { CSSProperties, ReactNode } from 'react';
import { SECTIONS } from '@/lib/sections';
import { Glyph } from './Brand';
import { SectionLink } from './SectionLink';

export function Footer({ ciudad }: { ciudad?: string }) {
  return (
    <footer className="site-footer mono">
      <span>© {new Date().getFullYear()} Undefined</span>
      <span>{ciudad}</span>
      <span>www.undfinedclub.org</span>
    </footer>
  );
}

type Head = { num: string; title: string; bg: string; glyph?: (typeof SECTIONS)[number]['glyph'] };
type Tecla = { href: string; label: string };

/**
 * Cada página es un "panel" de terminal: barra rayada con su número, cuerpo con título y bajada,
 * y abajo las teclas de función (PF7 anterior · PF3 inicio · PF8 siguiente).
 * Las secciones del carrusel pasan `index` (las teclas se calculan solas);
 * las páginas fuera de él (cuentas, HackMeThon) pasan `head` y, si quieren, `back`/`next`.
 */
export function PageShell({ index, head, back, next, estado, bajada, ciudad, children }: {
  index?: number; head?: Head; back?: Tecla; next?: Tecla; estado?: string; bajada?: ReactNode; ciudad?: string; children: ReactNode;
}) {
  const s: Head = head ?? SECTIONS[index ?? 0];
  const N = SECTIONS.length;
  const enCarrusel = index !== undefined && !head;
  // Teclas PF: la sección anterior/siguiente con página propia (se saltan las que son enlaces externos).
  const vecina = (paso: 1 | -1) => {
    let i = index!;
    do { i = ((i + paso - 1 + (N - 1)) % (N - 1)) + 1; } while (SECTIONS[i].externo && i !== index);
    return { href: SECTIONS[i].path, label: SECTIONS[i].title };
  };
  const prev = back ?? (enCarrusel ? vecina(-1) : { href: '/', label: 'Inicio' });
  const sig = next ?? (enCarrusel ? vecina(1) : undefined);
  return (
    <div className="page" style={{ '--page-bg': s.bg } as CSSProperties}>
      <section className="panel" aria-labelledby="titulo-pagina">
        <div className="panel-bar">
          <span className="panel-id">Panel {s.num}</span>
          <span className="panel-name">{s.title}</span>
          {estado && <span className="panel-stat">{estado}</span>}
        </div>
        <div className="panel-body">
          <div className="page-hero">
            <div className="page-hero-title">
              <h1 id="titulo-pagina">{s.title}</h1>
              {bajada ? <p className="page-hero-lede">{bajada}</p> : null}
            </div>
            {s.glyph ? <Glyph name={s.glyph} size={84} className="page-hero-glyph" /> : null}
          </div>
          <main className="page-main">{children}</main>
        </div>
        <nav className="panel-keys" aria-label="Navegación del panel">
          <SectionLink href={prev.href}>PF7=<span>{prev.label}</span></SectionLink>
          <SectionLink href="/">PF3=<span>Inicio</span></SectionLink>
          {sig ? <SectionLink href={sig.href}>PF8=<span>{sig.label}</span></SectionLink> : <span className="panel-key-off">PF8=—</span>}
        </nav>
      </section>
      <Footer ciudad={ciudad} />
    </div>
  );
}

export function SubHead({ title, sub }: { title: string; sub?: string | null }) {
  return (
    <div className="subhead">
      <h2>{title}</h2>
      {sub ? <p>{sub}</p> : null}
    </div>
  );
}

export function Cta({ text, href = '/contacto', label = 'Hablemos →' }: { text: string; href?: string; label?: string }) {
  return (
    <div className="cta">
      <p>{text}</p>
      <SectionLink href={href} className="btn btn--dark btn--lg">{label}</SectionLink>
    </div>
  );
}
