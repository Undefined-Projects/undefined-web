'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { refrescarMundo } from '@/lib/actions/mundo';
import { Casa3D } from '@/components/casa/Casa3D';
import { MuralLienzo } from '@/components/casa/MuralLienzo';
import { VACIO } from '@/lib/avatar';
import {
  ADORNOS, CERCAS, COLORES_CASA, DISENO_INICIAL, HUECOS, IGUAL, LUGARES_MURAL, MATERIALES, MAX_OBJETOS, PISOS, PUERTAS, SUELOS, T, TECHOS, VENTANAS,
  adorno, buzon, cerca, disenoAleatorio, texturaSuelo, texturasCasa, type DisenoCasa, type Tex,
} from '@/lib/mundo3d/casa';

type Num = { [K in keyof DisenoCasa]: DisenoCasa[K] extends number ? K : never }[keyof DisenoCasa];
type Bool = { [K in keyof DisenoCasa]: DisenoCasa[K] extends boolean ? K : never }[keyof DisenoCasa];

/** Un pedazo de textura pintado en un canvas chiquito (para las miniaturas de las opciones). */
function Miniatura({ tex, w = T, h = T, x = 0, y = 0, cw = w, ch = h }: { tex: Tex; w?: number; h?: number; x?: number; y?: number; cw?: number; ch?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const datos = new Uint8ClampedArray(w * h * 4); datos.set(new Uint8Array(tex.buffer, tex.byteOffset, tex.byteLength));
    for (let i = 3; i < datos.length; i += 4) if (datos[i]) datos[i] = 255;
    cv.getContext('2d')!.putImageData(new ImageData(datos, w, h), -x, -y, x, y, cw, ch);
  }, [tex, w, h, x, y, cw, ch]);
  return <canvas ref={ref} width={cw} height={ch} className="casa-mini" aria-hidden />;
}

const PESTANAS = [['estructura', 'Estructura'], ['colores', 'Colores'], ['fachada', 'Fachada'], ['techo', 'Techo'], ['mural', 'Mural'], ['jardin', 'Jardín'], ['navidad', 'Navidad']] as const;
type Pestana = (typeof PESTANAS)[number][0];
const GRUPOS = [['plantas', 'Plantas'], ['cosas', 'Cosas'], ['navidad', 'Navidad']] as const;
/** Para comparar con lo guardado: un mural en blanco es "sin mural". */
const firma = (d: DisenoCasa) => JSON.stringify({ ...d, mural: d.mural && /[1-9a-f]/.test(d.mural) ? d.mural : null });

/** Editor de la casita del Barrio, con vista 3D que se puede girar. Los cambios se ven en vivo y se guardan con un botón. */
export function CasaEditor({ inicial, parcela, usuario, avatar }: { inicial: DisenoCasa; parcela: number | null; usuario: string; avatar: string | null }) {
  const [d, setD] = useState<DisenoCasa>(inicial);
  const [guardado, setGuardado] = useState<DisenoCasa>(inicial);
  const [historia, setHistoria] = useState<DisenoCasa[]>([]);
  const [pestana, setPestana] = useState<Pestana>('estructura');
  const [pincel, setPincel] = useState<number | 'borrar'>(0);
  const [estado, setEstado] = useState<{ ok?: string; error?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const router = useRouter();
  const pendiente = parcela === null || firma(d) !== firma(guardado);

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

  // ── Jardín: poner y quitar adornos en los huecos ──
  const enHueco = (c: number, f: number) => d.objetos.find((o) => o[1] === c && o[2] === f);
  const tocarHueco = (c: number, f: number) => {
    const hay = enHueco(c, f), resto = d.objetos.filter((o) => o !== hay);
    if (pincel === 'borrar' || (hay && hay[0] === pincel)) { if (hay) poner({ ...d, objetos: resto }); return; }
    if (!hay && d.objetos.length >= MAX_OBJETOS) return setEstado({ error: `Caben hasta ${MAX_OBJETOS} adornos. Quita uno para poner otro.` });
    poner({ ...d, objetos: [...resto, [pincel, c, f]] });
  };
  const navidad = () => { // un atajo: todo lo navideño de un jalón
    const libres = HUECOS.filter(([c, f]) => !enHueco(c, f));
    const nuevos: [number, number, number][] = [];
    for (const k of [18, 23, 24, 19]) { const h = libres.shift(); if (h && d.objetos.length + nuevos.length < MAX_OBJETOS && !d.objetos.some((o) => o[0] === k)) nuevos.push([k, h[0], h[1]]); }
    poner({ ...d, lucesNavidad: true, corona: true, nieve: true, objetos: [...d.objetos, ...nuevos] });
  };

  // Miniaturas: un recorte de la fachada con cada muro / ventana / puerta, con los colores actuales.
  const muestras = useMemo(() => {
    const base: DisenoCasa = { ...d, pisos: 1, enredadera: false, porche: false, persianas: false, macetas: false, toldo: false, placa: false, neon: false, guirnalda: false, lucesNavidad: false, corona: false, mural: null };
    const cara = (x: Partial<DisenoCasa>, c: 'fi' | 'fd') => { const t = texturasCasa({ ...base, ...x }, '', null); return { tex: t.caras[c].tex, th: t.caras[c].th, RH: t.RH }; };
    return {
      material: MATERIALES.map((_, i) => cara({ material: i }, 'fi')),
      ventana: VENTANAS.map((_, i) => cara({ ventana: i }, 'fd')),
      puerta: PUERTAS.map((_, i) => cara({ puertaEstilo: i }, 'fi')),
    };
  }, [d]);
  const cercas = useMemo(() => CERCAS.map((_, i) => cerca({ ...d, cercaEstilo: i })), [d]);
  const suelos = useMemo(() => SUELOS.map((_, i) => texturaSuelo(i)), []);
  const buzones = useMemo(() => buzon(d), [d]);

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

  return (
    <div className="casa-taller">
      <div className="casa-taller-vista">
        <Casa3D diseno={d} usuario={usuario} avatar={avatar} />
        <div className="casa-acciones">
          <button type="button" className="btn btn--accent" onClick={guardar} disabled={ocupado || !pendiente}>
            {ocupado ? 'Guardando…' : parcela === null ? 'Construir mi casita' : pendiente ? 'Guardar cambios' : 'Guardada ✓'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={deshacer} disabled={!historia.length}>Deshacer</button>
          <button type="button" className="btn btn--ghost" onClick={() => poner({ ...disenoAleatorio(), mural: d.mural, muralLugar: d.muralLugar })}>Sorpréndeme</button>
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
          {pestana === 'mural' && <>
            <p className="muted">Pinta un mural de 16 × 16 en un muro de la planta baja. Lo transparente deja ver la pared.</p>
            <MuralLienzo valor={d.mural ?? VACIO} avatar={avatar}
              onTrazo={() => setHistoria((h) => [...h.slice(-49), d])}
              onCambio={(v) => { setD((x) => ({ ...x, mural: v })); setEstado(null); }} />
            {opciones('muralLugar', '¿Dónde va?', LUGARES_MURAL)}
          </>}
          {pestana === 'jardin' && <>
            <fieldset className="casa-campo"><legend>Adornos · {d.objetos.length} de {MAX_OBJETOS}</legend>
              <p className="muted">Elige un adorno y toca un lugar del jardín para ponerlo. Tócalo otra vez para quitarlo.</p>
              <div className="jardin-plano" aria-label="Plano del jardín visto desde arriba; la calle está abajo">
                <div className="jardin-casa" aria-hidden>Casa</div>
                <div className="jardin-buzon" aria-hidden title="Buzón"><Miniatura tex={buzones} /></div>
                {HUECOS.map(([c, f]) => {
                  const o = enHueco(c, f), a = o ? adorno(o[0]) : null;
                  return (
                    <button key={`${c},${f}`} type="button" className="jardin-hueco" style={{ gridColumn: c + 1, gridRow: f + 1 }}
                      aria-label={o ? `${ADORNOS[o[0]][0]}: quitar o cambiar` : 'Lugar vacío: poner adorno'} onClick={() => tocarHueco(c, f)}>
                      {a && <Miniatura tex={a.tex} />}
                    </button>
                  );
                })}
              </div>
              <span className="jardin-calle mono" aria-hidden>↓ calle</span>
            </fieldset>
            {GRUPOS.map(([g, n]) => (
              <fieldset key={g} className="casa-campo"><legend>{n}</legend>
                <div className="casa-opciones casa-opciones--mini">
                  {ADORNOS.map(([nombre, grupo], k) => grupo !== g ? null : (
                    <button key={k} type="button" className="casa-opcion" aria-pressed={pincel === k} onClick={() => setPincel(k)}>
                      <Miniatura tex={adorno(k)!.tex} /><span>{nombre}</span>
                    </button>
                  ))}
                  {g === 'cosas' && <button type="button" className="casa-opcion" aria-pressed={pincel === 'borrar'} onClick={() => setPincel('borrar')}><span className="casa-mini casa-mini--vacio" aria-hidden>✕</span><span>Quitar</span></button>}
                </div>
              </fieldset>
            ))}
            {opciones('suelo', 'Suelo', SUELOS, 0, (i) => suelos[i] ? <Miniatura tex={suelos[i]!} ch={24} /> : <span className="casa-mini casa-mini--pasto" aria-hidden />)}
            {extra('cerca', 'Cerca al frente')}
            {d.cerca && opciones('cercaEstilo', 'Estilo de cerca', CERCAS, 0, (i) => <Miniatura tex={cercas[i]} y={32} ch={32} />)}
            {d.objetos.length > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={() => poner({ ...d, objetos: [] })}>Quitar todos los adornos</button>}
          </>}
          {pestana === 'navidad' && <>
            <p className="muted">Para el concurso de la casita más navideña. Los foquitos brillan en el modo Noche.</p>
            <div><button type="button" className="btn btn--accent btn--sm" onClick={navidad}>Decorar para Navidad ✨</button></div>
            <div className="casa-extras">
              {extra('lucesNavidad', 'Series de luces en el alero y la puerta')}
              {extra('corona', 'Corona en la puerta')}
              {extra('nieve', 'Nieve en el techo')}
            </div>
            <p className="muted">Los adornos navideños están en la pestaña <button type="button" className="text-link text-link--light" onClick={() => { setPestana('jardin'); setPincel(18); }}>Jardín</button>: árbol, nochebuenas, piñata, nacimiento, muñeco de nieve, regalos y farolitos. Y prueba el suelo de nieve.</p>
          </>}
        </div>
        <div className="casa-pie">
          {parcela !== null && <Link className="text-link text-link--light" href={`/barrio/${usuario}`}>Ver mi casita en El Barrio →</Link>}
          {parcela !== null && <button type="button" className="btn btn--ghost btn--sm" onClick={quitar} disabled={ocupado}>Quitar casita</button>}
          {firma(d) !== firma(DISENO_INICIAL) && <button type="button" className="btn btn--ghost btn--sm" onClick={() => poner(DISENO_INICIAL)}>Empezar de cero</button>}
        </div>
      </div>
    </div>
  );
}
