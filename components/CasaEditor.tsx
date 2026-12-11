'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { refrescarMundo } from '@/lib/actions/mundo';
import { Casa3D } from '@/components/casa/Casa3D';
import {
  CERCAS, COLORES_CASA, DECORACIONES, DISENO_INICIAL, IGUAL, JARDINES, MATERIALES, PISOS, PUERTAS, T, TECHOS, VENTANAS,
  cerca, decoracion, disenoAleatorio, jardin, texturasCasa, type DisenoCasa, type Tex,
} from '@/lib/mundo3d/casa';

type Num = { [K in keyof DisenoCasa]: DisenoCasa[K] extends number ? K : never }[keyof DisenoCasa];
type Bool = { [K in keyof DisenoCasa]: DisenoCasa[K] extends boolean ? K : never }[keyof DisenoCasa];

/** Un pedazo de textura pintado en un canvas chiquito (para las miniaturas de las opciones). */
function Miniatura({ tex, w = T, h = T, x = 0, y = 0, cw = w, ch = h }: { tex: Tex; w?: number; h?: number; x?: number; y?: number; cw?: number; ch?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const datos = new Uint8ClampedArray(w * h * 4); datos.set(new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength));
    cv.getContext('2d')!.putImageData(new ImageData(datos, w, h), -x, -y, x, y, cw, ch);
  }, [tex, w, h, x, y, cw, ch]);
  return <canvas ref={ref} width={cw} height={ch} className="casa-mini" aria-hidden />;
}

const PESTANAS = [['estructura', 'Estructura'], ['colores', 'Colores'], ['fachada', 'Fachada'], ['techo', 'Techo'], ['jardin', 'Jardín']] as const;
type Pestana = (typeof PESTANAS)[number][0];

/** Editor de la casita del Barrio, con vista 3D que se puede girar. Los cambios se ven en vivo y se guardan con un botón. */
export function CasaEditor({ inicial, parcela, usuario, avatar }: { inicial: DisenoCasa; parcela: number | null; usuario: string; avatar: string | null }) {
  const [d, setD] = useState<DisenoCasa>(inicial);
  const [guardado, setGuardado] = useState<DisenoCasa>(inicial);
  const [historia, setHistoria] = useState<DisenoCasa[]>([]);
  const [pestana, setPestana] = useState<Pestana>('estructura');
  const [estado, setEstado] = useState<{ ok?: string; error?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const router = useRouter();
  const pendiente = parcela === null || JSON.stringify(d) !== JSON.stringify(guardado);

  // Avisar antes de salir con cambios sin guardar.
  useEffect(() => {
    if (!pendiente || parcela === null) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [pendiente, parcela]);

  const poner = (nuevo: DisenoCasa) => { setHistoria((h) => [...h.slice(-49), d]); setD(nuevo); setEstado(null); };
  const cambia = (k: Num | Bool, v: number | boolean) => { if (d[k] !== v) poner({ ...d, [k]: v }); };
  const deshacer = () => { if (!historia.length) return; setD(historia[historia.length - 1]); setHistoria(historia.slice(0, -1)); };

  const guardar = async () => {
    setOcupado(true); setEstado(null);
    const { data, error } = await createClient().rpc('guardar_casa', { p_diseno: d });
    setOcupado(false);
    if (error) return setEstado({ error: error.message });
    await refrescarMundo();
    setGuardado(d);
    setEstado({ ok: parcela === null ? `¡Listo! Tu casita está en la parcela ${Number(data) + 1} del Barrio.` : 'Casita guardada. Ya se ve así en el 3D World.' });
    router.refresh();
  };
  const quitar = async () => {
    if (!confirm('¿Quitar tu casita y dejar libre tu parcela?')) return;
    setOcupado(true); const { error } = await createClient().rpc('quitar_casa'); setOcupado(false);
    if (error) return setEstado({ error: error.message });
    await refrescarMundo();
    setEstado({ ok: 'Quitaste tu casita. Puedes volver a construirla cuando quieras.' }); router.refresh();
  };

  // Miniaturas: un recorte de la fachada con cada muro / ventana / puerta, con los colores actuales.
  const muestras = useMemo(() => {
    const base = { ...d, pisos: 1, enredadera: false, porche: false, persianas: false, macetas: false, toldo: false, placa: false, neon: false, guirnalda: false };
    const fi = (x: Partial<DisenoCasa>) => { const t = texturasCasa({ ...base, ...x }, '', null); return { tex: t.caras.fi.tex, th: t.caras.fi.th, RH: t.RH }; };
    return {
      material: MATERIALES.map((_, i) => fi({ material: i })),
      ventana: VENTANAS.map((_, i) => { const t = texturasCasa({ ...base, ventana: i }, '', null); return { tex: t.caras.fd.tex, th: t.caras.fd.th, RH: t.RH }; }),
      puerta: PUERTAS.map((_, i) => fi({ puertaEstilo: i })),
    };
  }, [d]);
  const sprites = useMemo(() => ({
    jardin: JARDINES.map((_, i) => jardin(i)?.tex ?? null),
    decoracion: DECORACIONES.map((_, i) => decoracion(i)?.tex ?? null),
    cerca: CERCAS.map((_, i) => cerca({ ...d, cercaEstilo: i })),
  }), [d]);

  const colores = (k: Num, titulo: string, igual = false) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className="casa-colores">
        {igual && <button type="button" className="casa-color casa-color--igual" aria-pressed={d[k] === IGUAL} aria-label={`${titulo}: igual que la pared`} title="Igual que la pared" onClick={() => cambia(k, IGUAL)}>=</button>}
        {COLORES_CASA.map(([c, n], i) => <button key={c} type="button" className="casa-color" style={{ background: c }} aria-pressed={d[k] === i} aria-label={`${titulo}: ${n}`} title={n} onClick={() => cambia(k, i)} />)}
      </div>
    </fieldset>
  );
  const opciones = (k: Num, titulo: string, lista: readonly string[], base = 0, mini?: (i: number) => React.ReactNode) => (
    <fieldset className="casa-campo"><legend>{titulo}</legend>
      <div className={`casa-opciones${mini ? ' casa-opciones--mini' : ''}`}>{lista.map((n, i) => (
        <button key={n} type="button" className="casa-opcion" aria-pressed={d[k] === i + base} onClick={() => cambia(k, i + base)}>
          {mini?.(i)}<span>{n}</span>
        </button>
      ))}</div>
    </fieldset>
  );
  const extra = (k: Bool, n: string, nota?: string) => (
    <label className="check"><input type="checkbox" checked={d[k]} onChange={(e) => cambia(k, e.target.checked)} /><span>{n}{nota && <small className="muted"> · {nota}</small>}</span></label>
  );
  const spriteMini = (t: Tex | null) => t ? <Miniatura tex={t} /> : <span className="casa-mini casa-mini--vacio" aria-hidden>—</span>;

  return (
    <div className="casa-taller">
      <div className="casa-taller-vista">
        <Casa3D diseno={d} usuario={usuario} avatar={avatar} />
        <div className="casa-acciones">
          <button type="button" className="btn btn--accent" onClick={guardar} disabled={ocupado || !pendiente}>
            {ocupado ? 'Guardando…' : parcela === null ? 'Construir mi casita' : pendiente ? 'Guardar cambios' : 'Guardada ✓'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={deshacer} disabled={!historia.length}>Deshacer</button>
          <button type="button" className="btn btn--ghost" onClick={() => poner(disenoAleatorio())}>Sorpréndeme</button>
          {pendiente && parcela !== null && <button type="button" className="btn btn--ghost" onClick={() => poner(guardado)}>Descartar cambios</button>}
        </div>
        <p className={`form-status${estado?.error ? ' form-status--error' : ''}`} role="status">{estado?.error ?? estado?.ok ?? (pendiente && parcela !== null ? 'Tienes cambios sin guardar.' : '')}</p>
      </div>

      <div className="casa-taller-opciones card card--glass">
        <div className="casa-tabs" role="tablist" aria-label="Partes de tu casita">
          {PESTANAS.map(([k, n]) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={pestana === k} onClick={() => setPestana(k)}>{n}</button>
          ))}
        </div>
        <div className="casa-panel" role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`tab-${pestana}`}>
          {pestana === 'estructura' && <>
            {opciones('pisos', 'Pisos', PISOS, 1)}
            {opciones('material', 'Muros', MATERIALES, 0, (i) => { const m = muestras.material[i]; return <Miniatura tex={m.tex} h={m.th} y={m.RH + 2} cw={T} ch={22} />; })}
            <div className="casa-extras">
              {extra('porche', 'Porche con columnas')}
              {extra('balcon', 'Balcón', d.pisos > 1 ? 'en los pisos de arriba' : 'necesita 2 pisos o más')}
              {extra('enredadera', 'Enredadera en los muros')}
            </div>
          </>}
          {pestana === 'colores' && <>
            {colores('pared', 'Pared')}
            {colores('paredBaja', 'Planta baja (= igual que la pared)', true)}
            {colores('techo', 'Techo')}
            {colores('puerta', 'Puerta y buzón')}
            {colores('marco', 'Marcos, cornisas, toldo, porche y cerca')}
            {d.neon && colores('neonColor', 'Neón')}
          </>}
          {pestana === 'fachada' && <>
            {opciones('puertaEstilo', 'Puerta', PUERTAS, 0, (i) => { const m = muestras.puerta[i]; return <Miniatura tex={m.tex} h={m.th} x={14} y={m.RH + 24} cw={36} ch={40} />; })}
            {opciones('ventana', 'Ventanas', VENTANAS, 0, (i) => { const m = muestras.ventana[i]; return <Miniatura tex={m.tex} h={m.th} x={12} y={m.RH + 14} cw={40} ch={34} />; })}
            <div className="casa-extras">
              {extra('placa', 'Placa con tu @usuario sobre la puerta')}
              {extra('toldo', 'Toldo sobre la puerta')}
              {extra('persianas', 'Persianas en las ventanas')}
              {extra('macetas', 'Macetas con flores')}
              {extra('luz', 'Luces encendidas', 'prueba el modo Noche')}
              {extra('neon', 'Tira de neón bajo el techo')}
              {extra('guirnalda', 'Guirnalda de foquitos')}
            </div>
          </>}
          {pestana === 'techo' && <>
            {opciones('techoEstilo', 'Forma', TECHOS)}
            <div className="casa-extras">
              {extra('chimenea', 'Chimenea con humo')}
              {extra('paneles', 'Paneles solares')}
              {extra('antena', 'Antena parabólica')}
              {extra('bandera', 'Bandera de Undefined')}
            </div>
          </>}
          {pestana === 'jardin' && <>
            {opciones('jardin', 'Planta o farol', JARDINES, 0, (i) => spriteMini(sprites.jardin[i]))}
            {opciones('decoracion', 'Algo más', DECORACIONES, 0, (i) => spriteMini(sprites.decoracion[i]))}
            {extra('cerca', 'Cerca al frente')}
            {d.cerca && opciones('cercaEstilo', 'Estilo de cerca', CERCAS, 0, (i) => <Miniatura tex={sprites.cerca[i]} y={32} ch={32} />)}
          </>}
        </div>
        <div className="casa-pie">
          {parcela !== null && <Link className="text-link text-link--light" href="/3d">Visitarla en el 3D World →</Link>}
          {parcela !== null && <button type="button" className="btn btn--ghost btn--sm" onClick={quitar} disabled={ocupado}>Quitar casita</button>}
          {JSON.stringify(d) !== JSON.stringify(DISENO_INICIAL) && <button type="button" className="btn btn--ghost btn--sm" onClick={() => poner(DISENO_INICIAL)}>Empezar de cero</button>}
        </div>
      </div>
    </div>
  );
}
