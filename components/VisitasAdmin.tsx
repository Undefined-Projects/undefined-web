import { nombreDeRuta } from '@/lib/visitas';

type Fila = { ruta: string; dia: string; n: number };
const DESTACADA = '/eventos/hackmethon-2';

/** Panel de visitas para organizadores: total por sección y, destacado, el resumen del HackMeThon 2.0 día por día. */
export function VisitasAdmin({ filas, hoy }: { filas: Fila[]; hoy: string }) {
  const haceDias = (d: number) => { const x = new Date(`${hoy}T12:00:00`); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10); };
  const desde7 = haceDias(6);
  const porRuta = new Map<string, { total: number; semana: number; hoy: number }>();
  for (const f of filas) {
    const r = porRuta.get(f.ruta) ?? { total: 0, semana: 0, hoy: 0 };
    r.total += f.n; if (f.dia >= desde7) r.semana += f.n; if (f.dia === hoy) r.hoy += f.n;
    porRuta.set(f.ruta, r);
  }
  const lista = [...porRuta].sort((a, b) => b[1].total - a[1].total);
  const total = lista.reduce((s, [, r]) => s + r.total, 0);
  const max = Math.max(1, ...lista.map(([, r]) => r.total));

  // HackMeThon 2.0: últimos 30 días
  const dias = Array.from({ length: 30 }, (_, i) => haceDias(29 - i));
  const hm = new Map(filas.filter((f) => f.ruta === DESTACADA).map((f) => [f.dia, f.n]));
  const serie = dias.map((d) => [d, hm.get(d) ?? 0] as const);
  const maxDia = Math.max(1, ...serie.map(([, n]) => n));
  const hmR = porRuta.get(DESTACADA) ?? { total: 0, semana: 0, hoy: 0 };
  const corta = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

  return (
    <section className="stack visitas-admin" aria-labelledby="visitas-titulo">
      <h2 id="visitas-titulo" className="admin-serie">Visitas</h2>
      <p className="mono muted">Una visita = una persona abriendo una página en una sesión del navegador. No se guarda nada de quién visita.</p>

      <article className="card card--accent visitas-hm">
        <div className="visitas-hm-cab">
          <div><span className="eyebrow">Destacado</span><strong>HackMeThon 2.0 · resumen</strong></div>
          <dl className="visitas-cifras">
            <div><dt>Total</dt><dd>{hmR.total.toLocaleString('es-MX')}</dd></div>
            <div><dt>7 días</dt><dd>{hmR.semana.toLocaleString('es-MX')}</dd></div>
            <div><dt>Hoy</dt><dd>{hmR.hoy.toLocaleString('es-MX')}</dd></div>
          </dl>
        </div>
        <div className="visitas-dias" role="img" aria-label={`Visitas diarias al resumen del HackMeThon 2.0 en los últimos 30 días; máximo ${maxDia}.`}>
          {serie.map(([d, n]) => (
            <span key={d} className="visitas-dia" title={`${corta(d)}: ${n} ${n === 1 ? 'visita' : 'visitas'}`}>
              <span className="visitas-dia-barra" style={{ height: `${(n / maxDia) * 100}%` }} />
            </span>
          ))}
        </div>
        <div className="visitas-eje mono"><span>{corta(dias[0])}</span><span>máx. {maxDia} al día</span><span>{corta(dias[29])}</span></div>
      </article>

      <article className="card card--glass">
        <table className="tabla visitas-tabla">
          <thead><tr><th>Sección</th><th className="num">Hoy</th><th className="num">7 días</th><th className="num">Total</th></tr></thead>
          <tbody>
            {lista.map(([ruta, r]) => (
              <tr key={ruta} className={ruta === DESTACADA ? 'visitas-fila--hm' : undefined}>
                <td>
                  <span className="visitas-nombre">{nombreDeRuta(ruta)}</span> <span className="mono muted">{ruta}</span>
                  <span className="visitas-pista"><span style={{ width: `${(r.total / max) * 100}%` }} /></span>
                </td>
                <td className="num">{r.hoy}</td><td className="num">{r.semana}</td><td className="num"><b>{r.total.toLocaleString('es-MX')}</b></td>
              </tr>
            ))}
            {!lista.length && <tr><td colSpan={4} className="muted">Todavía no hay visitas registradas.</td></tr>}
          </tbody>
          {lista.length > 0 && <tfoot><tr><td>Todo el sitio</td><td className="num">{lista.reduce((s, [, r]) => s + r.hoy, 0)}</td><td className="num">{lista.reduce((s, [, r]) => s + r.semana, 0)}</td><td className="num"><b>{total.toLocaleString('es-MX')}</b></td></tr></tfoot>}
        </table>
      </article>
    </section>
  );
}
