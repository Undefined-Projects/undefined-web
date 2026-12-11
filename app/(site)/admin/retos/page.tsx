import type { Metadata } from 'next';
import { PageShell } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { borrarReto, guardarReto } from '@/lib/actions/retos';
import { aInput, fechaHora } from '@/lib/hora';
import { headHack } from '@/lib/heads';
import type { Database } from '@/lib/supabase/types';

export const metadata: Metadata = { title: 'Retos de la semana', robots: { index: false } };

type Reto = Database['public']['Tables']['retos']['Row'];

/** Formulario de un reto: vacío para crear, con sus datos para editar. */
function FormReto({ r }: { r?: Reto }) {
  const semana = new Date(Date.now() + 7 * 864e5).toISOString();
  return (
    <ActionForm action={guardarReto} submit={r ? 'Guardar cambios' : 'Publicar reto'} className={r ? 'form form--flush' : 'card card--light form'}>
      {!r && <h2 className="form-title">Nuevo reto</h2>}
      {r && <input type="hidden" name="id" value={r.id} />}
      <label className="field"><span>Título</span><input name="titulo" required minLength={3} maxLength={80} defaultValue={r?.titulo} placeholder="Señal de la Fosa 09" /></label>
      <label className="field"><span>Enunciado</span><textarea name="enunciado" required minLength={10} maxLength={4000} rows={5} defaultValue={r?.enunciado} /></label>
      <div className="form-row">
        <label className="field"><span>Respuestas aceptadas (una por renglón)</span><textarea name="respuestas" required rows={3} defaultValue={r?.respuestas.join('\n')} placeholder={'33\ntreinta y tres'} /></label>
        <label className="field"><span>Pista (opcional)</span><textarea name="pista" maxLength={400} rows={3} defaultValue={r?.pista ?? ''} /></label>
      </div>
      <label className="field"><span>Explicación (se publica cuando cierra)</span><textarea name="explicacion" maxLength={4000} rows={3} defaultValue={r?.explicacion ?? ''} /></label>
      <div className="form-row form-row--3">
        <label className="field"><span>Abre</span><input type="datetime-local" name="abre_en" required defaultValue={aInput(r?.abre_en ?? new Date().toISOString())} /></label>
        <label className="field"><span>Cierra</span><input type="datetime-local" name="cierra_en" required defaultValue={aInput(r?.cierra_en ?? semana)} /></label>
        <label className="field"><span>Puntos (1 a 5)</span><input type="number" name="puntos" required min={1} max={5} defaultValue={r?.puntos ?? 1} /></label>
      </div>
      <p className="mono muted">Al comparar no importan mayúsculas, acentos ni espacios de más. Cada persona tiene 10 intentos por hora.</p>
    </ActionForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: retos }, { data: resueltos }] = await Promise.all([
    supabase.from('retos').select('*').order('abre_en', { ascending: false }),
    supabase.from('reto_resueltos').select('reto_id'),
  ]);
  const ahora = new Date().toISOString();
  const cuenta = (id: string) => (resueltos ?? []).filter((x) => x.reto_id === id).length;
  const estado = (r: Reto) => (r.abre_en > ahora ? 'Programado' : r.cierra_en > ahora ? 'Abierto' : 'Cerrado');
  return (
    <PageShell head={headHack('Retos de la semana', 'ADMIN')} back={{ href: '/admin', label: 'Organizadores' }}
      bajada="Acertijos cortos para la comunidad entre eventos. Cada reto resuelto suma sus puntos al ranking global.">
      <FormReto />
      <div className="stack">
        {(retos ?? []).map((r) => (
          <details key={r.id} className="card card--glass reto-admin">
            <summary>
              <span className="eyebrow">{estado(r)} · {fechaHora(r.abre_en)} → {fechaHora(r.cierra_en)}</span>
              <strong>{r.titulo}</strong>
              <span className="mono muted">{cuenta(r.id)} {cuenta(r.id) === 1 ? 'persona lo resolvió' : 'personas lo resolvieron'} · {r.puntos} {r.puntos === 1 ? 'punto' : 'puntos'}</span>
            </summary>
            <FormReto r={r} />
            <form action={borrarReto} className="row-actions">
              <input type="hidden" name="id" value={r.id} />
              <button className="btn btn--ghost" type="submit">Borrar reto (y sus puntos)</button>
            </form>
          </details>
        ))}
      </div>
    </PageShell>
  );
}
