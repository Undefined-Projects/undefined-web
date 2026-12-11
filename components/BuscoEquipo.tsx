import Link from 'next/link';
import { ActionForm } from './ActionForm';
import { PixelAvatar } from './PixelAvatar';
import { mostrarmeBuscando } from '@/lib/actions/comunidad';

export type Buscando = { usuario: string; nombre: string; avatar: string | null; intereses: string[]; nota: string | null };
/** Lo de quien mira: si está inscrito sin equipo en este evento y si ya se muestra en el tablero. */
export type MiBusqueda = { visible: boolean; nota: string | null } | null;

/** Interruptor para aparecer en el tablero, con una nota para que te contacten. */
export function FormBuscando({ evento, mi, hm3 = false }: { evento: string; mi: NonNullable<MiBusqueda>; hm3?: boolean }) {
  const nota = <input type="text" name="nota" maxLength={160} defaultValue={mi.nota ?? ''} placeholder="Qué sabes hacer y cómo contactarte: Instagram, Discord…" />;
  return hm3 ? (
    <ActionForm action={mostrarmeBuscando} submit="GUARDAR" pending="GUARDANDO…" className="hm3-form" btn="hm3-boton">
      <input type="hidden" name="evento" value={evento} />
      <label className="hm3-check"><input type="checkbox" name="visible" defaultChecked={mi.visible} />Aparecer en &quot;Busco equipo&quot; para que otras personas me encuentren.</label>
      <label>NOTA (PÚBLICA, OPCIONAL){nota}</label>
    </ActionForm>
  ) : (
    <ActionForm action={mostrarmeBuscando} submit="Guardar" className="form form--inline busco-form">
      <input type="hidden" name="evento" value={evento} />
      <label className="check"><input type="checkbox" name="visible" defaultChecked={mi.visible} /><span>Aparecer en &quot;Busco equipo&quot; para que otras personas me encuentren.</span></label>
      <label className="field"><span>Nota (pública, opcional)</span>{nota}</label>
    </ActionForm>
  );
}

/** Tablero de quienes están inscritos sin equipo y quieren que les encuentren. */
export function TableroBuscando({ personas, vacio }: { personas: Buscando[]; vacio: string }) {
  if (!personas.length) return <p className="muted">{vacio}</p>;
  return (
    <ul className="busco-grid">
      {personas.map((p) => (
        <li key={p.usuario}>
          <Link className="card card--glass busco-card" href={`/hackers/${p.usuario}`}>
            <PixelAvatar avatar={p.avatar} usuario={p.usuario} size={44} round={false} />
            <span className="busco-quien"><strong>{p.nombre}</strong><span className="mono">@{p.usuario}</span></span>
            {p.nota && <span className="busco-nota">“{p.nota}”</span>}
            {p.intereses.length > 0 && <span className="busco-tags">{p.intereses.slice(0, 5).map((t) => <span key={t} className="tag">{t}</span>)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
