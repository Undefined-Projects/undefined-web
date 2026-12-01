'use client';

/**
 * El "monitor" del sitio, en el estilo terminal de HACK(ME)THON:
 * - <Crt/>: marco del mueble, líneas de barrido, brillo del fósforo y una banda que recorre la pantalla.
 * - <MenuBar/>: barra superior con las secciones numeradas, HackMeThon, comunidad y la cuenta.
 * - <StatusBar/>: "línea 24" de abajo: estado, panel actual, ruta, hora de Chihuahua y posición.
 */
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { SECTIONS, sectionIndexOf } from '@/lib/sections';
import { SectionLink } from './SectionLink';
import { AccountChip } from './AccountChip';

export function Crt() {
  return (
    <div className="crt-capas" aria-hidden="true">
      <div className="crt-bloom" />
      <div className="crt-lineas" />
      <div className="crt-barrido" />
      <div className="crt-mueble" />
    </div>
  );
}

const CORTOS = ['Inicio', 'Nosotros', 'Misión', '3D World', 'Eventos', 'Instagram', 'Equipo', 'Aliados', 'Contacto'];

export function MenuBar() {
  const pathname = usePathname();
  const actual = sectionIndexOf(pathname);
  const [abierto, setAbierto] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => setAbierto(false), [pathname]);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menu.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', cerrar);
    return () => { document.removeEventListener('mousedown', cerrar); document.removeEventListener('keydown', cerrar); };
  }, [abierto]);

  const enlaces = (
    <>
      {SECTIONS.slice(1).map((s) => s.externo ? (
        <a key={s.index} href={s.externo} target="_blank" rel="noreferrer" aria-label={`${CORTOS[s.index]} (se abre en otra pestaña)`}>
          <b>{s.index}</b>{CORTOS[s.index]} ↗
        </a>
      ) : (
        <SectionLink key={s.index} href={s.path} aria-current={actual === s.index ? 'page' : undefined}>
          <b>{s.index}</b>{CORTOS[s.index]}
        </SectionLink>
      ))}
      <SectionLink href="/hackmethon" aria-current={pathname.startsWith('/hackmethon') ? 'page' : undefined}><b>◆</b>Hack(me)thon</SectionLink>
      <SectionLink href="/comunidad" aria-current={pathname === '/comunidad' ? 'page' : undefined}><b>◎</b>Comunidad</SectionLink>
    </>
  );

  return (
    <header className="menubar">
      <SectionLink href="/" className="menubar-sys" aria-label="Undefined, inicio">UNDEFINED<span>.SAS</span></SectionLink>
      <nav className="menubar-opts" aria-label="Secciones">{enlaces}</nav>
      <div className="menubar-menu" ref={menu}>
        <button type="button" className="menubar-boton" aria-expanded={abierto} aria-controls="menu-movil" onClick={() => setAbierto((v) => !v)}>
          {abierto ? 'Cerrar ×' : 'Menú ≡'}
        </button>
        {abierto && <nav id="menu-movil" className="menubar-desplegable" aria-label="Secciones">{enlaces}</nav>}
      </div>
      <AccountChip />
    </header>
  );
}

function useReloj() {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Chihuahua', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

export function StatusBar() {
  const pathname = usePathname();
  const i = sectionIndexOf(pathname);
  const reloj = useReloj();
  const panel = i >= 0 ? `Panel ${SECTIONS[i].num} · ${SECTIONS[i].title}` : pathname.split('/').filter(Boolean)[0]?.toUpperCase() ?? '';
  return (
    <footer className="oia" aria-label="Barra de estado">
      <span className="oia-celda oia-sys"><b>●</b> En línea</span>
      <span className="oia-celda oia-panel">{panel}</span>
      <span className="oia-celda oia-ruta">{pathname}</span>
      <span className="oia-celda oia-reloj">{reloj || '--:--:--'} CUU</span>
      <span className="oia-celda oia-pos">{i >= 0 ? `${String(i + 1).padStart(3, '0')}/${String(SECTIONS.length).padStart(3, '0')}` : '---/---'}</span>
    </footer>
  );
}
