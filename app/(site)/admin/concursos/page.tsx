import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { borrarConcurso, guardarConcurso } from '@/lib/actions/concursos';
import { CATEGORIAS, faseDe, type Concurso } from '@/lib/barrio';
import { aInput, fechaHora } from '@/lib/hora';
import { headHack } from '@/lib/heads';

export const metadata: Metadata = { title: 'Concursos del Barrio', robots: { index: false } };

const FASE = { construccion: 'Construcción', votacion: 'Votación', resultados: 'Cerrado' };

/** Formulario de un concurso: vacío para crear, con sus datos para editar. */
function FormConcurso({ c }: { c?: Concurso }) {
  const dias = (n: number) => new Date(Date.now() + n * 864e5).toISOString();
  const congelado = !!c?.congelado_en;
  return (
    <ActionForm action={guardarConcurso} submit={c ? 'Guardar cambios' : 'Crear concurso'} className={c ? 'form form--flush' : 'card card--light form'}>
      {!c && <h2 className="form-title">Nuevo concurso</h2>}
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="form-row">
        <label className="field"><span>Nombre</span><input name="nombre" required minLength={3} maxLength={80} defaultValue={c?.nombre} placeholder="La casa más bonita del Barrio · Navidad 2026" /></label>
        <label className="field"><span>Identificador</span><input name="slug" required pattern="[a-z0-9\-]{3,40}" defaultValue={c?.slug} placeholder="navidad-2026" /></label>
      </div>
      <label className="field"><span>Descripción (opcional)</span><textarea name="descripcion" maxLength={1000} rows={3} defaultValue={c?.descripcion ?? ''} placeholder="Decora tu casita para las fiestas…" /></label>
      <fieldset className="campo-opciones">
        <legend>Categorías</legend>
        {Object.entries(CATEGORIAS).map(([id, cat]) => (
          <label key={id} className="check"><input type="checkbox" name="categorias" value={id} defaultChecked={c ? c.categorias.includes(id) : id !== 'jurado'} /><span>{cat.nombre} <small className="muted">· {cat.como}</small></span></label>
        ))}
      </fieldset>
      <div className="form-row">
        <label className="field"><span>Cierra la construcción {congelado && '(ya se congelaron las casitas)'}</span><input type="datetime-local" name="construccion_hasta" required readOnly={congelado} defaultValue={aInput(c?.construccion_hasta ?? dias(10))} /></label>
        <label className="field"><span>Cierra la votación</span><input type="datetime-local" name="votacion_hasta" required defaultValue={aInput(c?.votacion_hasta ?? dias(15))} /></label>
      </div>
      <p className="mono muted">Al cerrar la construcción se congela una copia de cada casita: es lo que se vota. Los resultados se publican solos al cerrar la votación.</p>
    </ActionForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: concursos }, { data: casas }, { data: votos }] = await Promise.all([
    supabase.from('concursos').select('*').order('construccion_hasta', { ascending: false }),
    supabase.from('concurso_casas').select('concurso_id'),
    supabase.from('concurso_votos').select('concurso_id, votante'),
  ]);
  const cuenta = <T extends { concurso_id: string }>(l: T[] | null, id: string) => (l ?? []).filter((x) => x.concurso_id === id);
  return (
    <PageShell head={headHack('Concursos del Barrio', 'ADMIN')} back={{ href: '/admin', label: 'Organizadores' }}
      bajada={<>La casa más bonita del Barrio: construcción → votación → resultados. Se ve en <Link href="/barrio">/barrio</Link>.</>}>
      <FormConcurso />
      <div className="stack">
        {(concursos ?? []).map((c) => (
          <details key={c.id} className="card card--glass reto-admin">
            <summary>
              <span className="eyebrow">{FASE[faseDe(c)]} · construcción hasta {fechaHora(c.construccion_hasta)} · votación hasta {fechaHora(c.votacion_hasta)}</span>
              <strong>{c.nombre}</strong>
              <span className="mono muted">{c.congelado_en ? `${cuenta(casas, c.id).length} casitas` : 'Sin congelar'} · {cuenta(votos, c.id).length} {cuenta(votos, c.id).length === 1 ? 'voto' : 'votos'} de {new Set(cuenta(votos, c.id).map((v) => v.votante)).size} {new Set(cuenta(votos, c.id).map((v) => v.votante)).size === 1 ? 'persona' : 'personas'}</span>
            </summary>
            <FormConcurso c={c} />
            <form action={borrarConcurso} className="row-actions">
              <input type="hidden" name="id" value={c.id} />
              <button className="btn btn--ghost" type="submit">Borrar concurso (con sus votos)</button>
            </form>
          </details>
        ))}
      </div>
    </PageShell>
  );
}
