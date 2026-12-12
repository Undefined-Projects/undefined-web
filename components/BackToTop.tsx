'use client';
import { useEffect, useState } from 'react';
import { useStage } from './Stage';

export function BackToTop() {
  const [show, setShow] = useState(false);
  const busy = useStage()?.busy ?? false;
  // Una marca de 500px al inicio del documento: el botón aparece cuando sale de la vista.
  // (Un IntersectionObserver no obliga al navegador a recalcular la página en cada evento de scroll, como sí lo hace leer scrollY.)
  useEffect(() => {
    const marca = document.createElement('div');
    marca.setAttribute('aria-hidden', 'true');
    marca.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:500px;pointer-events:none;visibility:hidden';
    document.body.appendChild(marca);
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting));
    io.observe(marca);
    return () => { io.disconnect(); marca.remove(); };
  }, []);
  const visible = show && !busy;
  return (
    <button
      type="button"
      className={`to-top${visible ? ' is-visible' : ''}`}
      aria-label="Subir al inicio de la página"
      tabIndex={visible ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
