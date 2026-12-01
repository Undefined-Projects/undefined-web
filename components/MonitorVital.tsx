'use client';
import { useEffect, useState } from 'react';

/**
 * Monitor de signos vitales del evento: ECG animado, frecuencia que late y cuenta regresiva al inicio.
 * Antes del evento cuenta DD:HH:MM:SS; durante, dice "En quirófano"; después, "Alta".
 */
export function MonitorVital({ inicio, fin, titulo = 'Paciente · ECG' }: { inicio: string | null; fin: string | null; titulo?: string }) {
  const [ahora, setAhora] = useState<number | null>(null);
  const [fc, setFc] = useState(74);
  useEffect(() => {
    setAhora(Date.now());
    const id = window.setInterval(() => { setAhora(Date.now()); setFc(70 + Math.round(Math.random() * 8)); }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const t0 = inicio ? Date.parse(inicio) : NaN, t1 = fin ? Date.parse(fin) : NaN;
  let etiqueta = 'Sin programar', cuenta = '--:--:--:--';
  if (ahora && !Number.isNaN(t0)) {
    if (ahora < t0) {
      const s = Math.floor((t0 - ahora) / 1000);
      const p = (n: number) => String(n).padStart(2, '0');
      cuenta = `${p(Math.floor(s / 86400))}:${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
      etiqueta = 'Para la incisión';
    } else if (Number.isNaN(t1) || ahora < t1) { etiqueta = 'Ritmo'; cuenta = 'EN QUIRÓFANO'; }
    else { etiqueta = 'Procedimiento'; cuenta = 'ALTA'; }
  }
  return (
    <div className="monitor" aria-label={`${titulo}. ${etiqueta}: ${cuenta}`}>
      <div className="monitor-barra"><span>{titulo}</span><span className="monitor-rec">● REC</span></div>
      <svg className="monitor-ecg" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 H30 L35 26 L40 30 H55 L60 34 L65 6 L70 44 L75 30 H95 L105 22 L115 30 H130 L135 26 L140 30 H155 L160 34 L165 6 L170 44 L175 30 H200" />
      </svg>
      <div className="monitor-datos">
        <div><small>FC</small><strong>{fc} <span className="monitor-latido">♥</span></strong><small>LPM</small></div>
        <div><small>{etiqueta}</small><strong className="monitor-cuenta">{cuenta}</strong><small>{cuenta.includes(':') ? 'DD:HH:MM:SS' : ' '}</small></div>
      </div>
    </div>
  );
}
