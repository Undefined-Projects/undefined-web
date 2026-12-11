import Link from 'next/link';
import { ActionForm } from './ActionForm';
import { PixelAvatar } from './PixelAvatar';
import { responderReto } from '@/lib/actions/comunidad';
import { fechaHora } from '@/lib/hora';
import type { RetoPublico } from '@/lib/retos';

type Resolvio = { usuario: string; avatar: string | null };

/** El reto de la semana: enunciado, pista, quién lo ha resuelto y la caja para responder. */
export function RetoSemana({ reto, resolvieron, resuelto, sesion }: { reto: RetoPublico; resolvieron: Resolvio[]; resuelto: boolean; sesion: boolean }) {
  return (
    <article className="card card--light reto">
      <div className="reto-cab">
        <span className="chip">Reto de la semana</span>
        <span className="mono muted">Cierra {fechaHora(reto.cierra_en)} · {reto.puntos} {reto.puntos === 1 ? 'punto' : 'puntos'}</span>
      </div>
      <h3 className="reto-titulo">{reto.titulo}</h3>
      <p className="reto-enunciado">{reto.enunciado}</p>
      {reto.pista && <details className="reto-pista"><summary>Ver pista</summary><p>{reto.pista}</p></details>}
      {resuelto ? (
        <p className="reto-ok mono">» ¡Lo resolviste! Ya cuenta en el ranking.</p>
      ) : sesion ? (
        <ActionForm action={responderReto} submit="Responder" pending="Revisando…" className="form form--inline reto-form" btn="btn btn--accent">
          <input type="hidden" name="reto" value={reto.id} />
          <label className="field"><span>Tu respuesta</span><input name="respuesta" required maxLength={200} autoComplete="off" /></label>
        </ActionForm>
      ) : (
        <p className="mono"><Link className="text-link" href="/entrar?next=/comunidad%23reto">Entra a tu cuenta</Link> para responder y sumar puntos.</p>
      )}
      <Resolvieron lista={resolvieron} />
    </article>
  );
}

function Resolvieron({ lista }: { lista: Resolvio[] }) {
  if (!lista.length) return <p className="muted reto-quien">Nadie lo ha resuelto todavía. ¡Sé la primera persona!</p>;
  return (
    <div className="reto-quien">
      <span className="eyebrow">{lista.length} {lista.length === 1 ? 'persona lo resolvió' : 'personas lo resolvieron'}</span>
      <span className="reto-avatares">
        {lista.slice(0, 12).map((r) => (
          <Link key={r.usuario} href={`/hackers/${r.usuario}`} title={`@${r.usuario}`}><PixelAvatar avatar={r.avatar} usuario={r.usuario} size={28} round={false} /></Link>
        ))}
        {lista.length > 12 && <span className="mono muted">+{lista.length - 12}</span>}
      </span>
    </div>
  );
}

/** Retos que ya cerraron, con su explicación. */
export function RetosPasados({ retos, resueltos }: { retos: RetoPublico[]; resueltos: Map<string, Resolvio[]> }) {
  if (!retos.length) return null;
  return (
    <details className="mundo-lista retos-pasados">
      <summary>Retos anteriores ({retos.length})</summary>
      <ul>
        {retos.map((r) => (
          <li key={r.id}>
            <strong>{r.titulo}</strong> <span className="mono muted">· {resueltos.get(r.id)?.length ?? 0} lo resolvieron</span>
            <p>{r.enunciado}</p>
            {r.explicacion && <p className="reto-explicacion"><span className="eyebrow">Solución</span> {r.explicacion}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}
