import type { ReactNode } from 'react';
import type { ContenidoEvento, Par } from '@/lib/contenido-evento';
import type { Fase } from '@/lib/eventos';

/** Recuadro tipo expediente: barra rayada con número y título, cuerpo con escuadras. */
export function Expediente({ id, num, nombre, estado, titulo, children }: { id?: string; num: string; nombre: string; estado?: string; titulo?: string; children: ReactNode }) {
  return (
    <section id={id} className="exp" aria-labelledby={id ? `${id}-t` : undefined}>
      <div className="exp-barra"><span className="panel-id">{num}</span><span className="panel-name">{nombre}</span>{estado && <span className="panel-stat">{estado}</span>}</div>
      <div className="exp-cuerpo">
        {titulo && <h2 id={id ? `${id}-t` : undefined} className="exp-titulo">{titulo}</h2>}
        {children}
      </div>
    </section>
  );
}

const Datos = ({ datos }: { datos?: Par[] }) => datos?.length ? (
  <dl className="exp-datos">{datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
) : null;

export function Historia({ c }: { c: ContenidoEvento }) {
  const h = c.historia;
  if (!h) return null;
  return (
    <Expediente id="historia" num="01" nombre="Historia clínica" estado="Confidencial" titulo={h.titulo}>
      <Datos datos={h.expediente} />
      <div className="exp-texto">{h.parrafos?.map((p, i) => <p key={i}>{p}</p>)}</div>
    </Expediente>
  );
}

export function Diseccion({ c, fases }: { c: ContenidoEvento; fases: Fase[] }) {
  if (!c.fases && !fases.length) return null;
  return (
    <Expediente id="fases" num="02" nombre="Protocolo de disección" estado={`${fases.length} sistemas`} titulo={c.fases?.titulo}>
      {c.fases?.texto && <p className="exp-lede">{c.fases.texto}</p>}
      <Datos datos={c.fases?.puntos} />
      <ol className="sistemas">
        {fases.map((f) => (
          <li key={f.id} className="sistema">
            <span className="sistema-n">{f.orden}</span>
            <div>
              <strong>{f.nombre}</strong>
              {f.tema && <span className="sistema-tema">{f.tema}</span>}
              {f.descripcion && <p>{f.descripcion}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Expediente>
  );
}

export function Roles({ c }: { c: ContenidoEvento }) {
  const r = c.roles;
  if (!r?.puestos?.length) return null;
  return (
    <Expediente id="equipo" num="03" nombre="Equipo quirúrgico" estado={`${r.puestos.length} puestos`} titulo={r.titulo}>
      {r.texto && <p className="exp-lede">{r.texto}</p>}
      <div className="roles">
        {r.puestos.map((p, i) => (
          <article key={p.nombre} className="rol">
            <span className="rol-puesto">Puesto {String(i + 1).padStart(2, '0')}</span>
            <h3>{p.nombre}</h3>
            <p className="rol-si"><b>Concedido</b> {p.concedido}</p>
            <p className="rol-no"><b>Denegado</b> {p.denegado}</p>
            <p>{p.texto}</p>
          </article>
        ))}
      </div>
    </Expediente>
  );
}

export function Quirofano({ c }: { c: ContenidoEvento }) {
  const q = c.quirofano;
  if (!q) return null;
  return (
    <Expediente id="quirofano" num="04" nombre="Control de quirófano" estado="En línea" titulo={q.titulo}>
      <div className="exp-dos">
        <div className="exp-texto">{q.parrafos?.map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="stack">
          <Datos datos={q.datos} />
          {q.mapa && <a className="btn btn--accent" href={q.mapa} target="_blank" rel="noreferrer">▸ Abrir en mapas</a>}
        </div>
      </div>
    </Expediente>
  );
}

export function Protocolo({ c }: { c: ContenidoEvento }) {
  const p = c.protocolo;
  if (!p?.tiempos?.length) return null;
  return (
    <Expediente id="protocolo" num="05" nombre="Protocolo operatorio" estado={`${p.tiempos.length} tiempos`} titulo={p.titulo}>
      {p.texto && <p className="exp-lede">{p.texto}</p>}
      <ol className="tiempos">
        {p.tiempos.map(([h, n, t]) => (
          <li key={h} className={/confidencial/i.test(t) ? 'is-secreto' : ''}><span className="tiempo-h">{h}</span><strong>{n}</strong><span>{t}</span></li>
        ))}
      </ol>
    </Expediente>
  );
}

export function Preguntas({ c }: { c: ContenidoEvento }) {
  if (!c.faq?.length) return null;
  return (
    <Expediente id="ayuda" num="07" nombre="Contraindicaciones" estado={`${c.faq.length} temas`} titulo="Antes de entrar al quirófano">
      <div className="faq">
        {c.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>
    </Expediente>
  );
}

/** Índice de paneles (como la barra de menú de la página original). */
export function IndiceEvento({ c, hayFases }: { c: ContenidoEvento; hayFases: boolean }) {
  const items: [string, string][] = [];
  if (c.historia) items.push(['historia', 'Historia']);
  if (c.fases || hayFases) items.push(['fases', 'Disección']);
  if (c.roles) items.push(['equipo', 'Equipo']);
  if (c.quirofano) items.push(['quirofano', 'Quirófano']);
  if (c.protocolo) items.push(['protocolo', 'Protocolo']);
  items.push(['registro', 'Registro']);
  if (c.faq) items.push(['ayuda', 'Ayuda']);
  return (
    <nav className="indice-evento" aria-label="Secciones del evento">
      {items.map(([id, n], i) => <a key={id} href={`#${id}`}><b>{i + 1}</b>{n}</a>)}
    </nav>
  );
}
