import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { ESTADOS, TIPOS, TIPOS_PLURAL, type TipoEvento } from '@/lib/eventos';
import { crearEvento } from '@/lib/actions/admin';
import { fechaCorta } from '@/lib/hora';
import { headHack } from '@/lib/heads';
import { VisitasAdmin } from '@/components/VisitasAdmin';

export const metadata: Metadata = { title: 'Organizadores', robots: { index: false } };

export default async function Page() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: eventos }, { data: visitas }] = await Promise.all([
    supabase.from('eventos').select('*').order('inicia_en', { ascending: false, nullsFirst: true }),
    supabase.from('visitas').select('ruta, dia, n').order('dia').limit(20000),
  ]);
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chihuahua' });
  const tipos: TipoEvento[] = ['hackmethon', 'concurso', 'taller'];
  return (
    <PageShell head={headHack('Organizadores', 'ADMIN')} back={{ href: '/cuenta', label: 'Tu cuenta' }}
      bajada="Crea eventos, abre y cierra inscripciones, registra avances, puntos y asistencia.">
      <ActionForm action={crearEvento} submit="Crear evento" pending="Creando…" className="card card--light form">
        <h2 className="form-title">Nuevo evento</h2>
        <fieldset className="opciones">
          <legend>Tipo</legend>
          {tipos.map((t, i) => (
            <label key={t} className="opcion"><input type="radio" name="tipo" value={t} required defaultChecked={i === 0} /><span>{TIPOS[t]}</span></label>
          ))}
        </fieldset>
        <label className="field"><span>Nombre (opcional)</span><input name="nombre" maxLength={120} placeholder="Si lo dejas vacío: HackMeThon 3, Mini concurso 1, Taller 1…" /></label>
        <p className="mono muted">Taller: individual con asistencia y constancia. Concurso: individual por puntos. HackMeThon: equipos de 3 a 5 por fases + tiempo. Todo se puede cambiar después.</p>
      </ActionForm>

      <Link href="/admin/retos" className="card card--glass value edicion-card">
        <span className="eyebrow">Comunidad</span>
        <strong>Retos de la semana →</strong>
        <span>Publica acertijos para la comunidad y revisa quién los resolvió.</span>
      </Link>
      <Link href="/admin/concursos" className="card card--glass value edicion-card">
        <span className="eyebrow">Comunidad</span>
        <strong>Concursos del Barrio →</strong>
        <span>La casa más bonita: fechas, categorías, votos y resultados.</span>
      </Link>

      <VisitasAdmin filas={visitas ?? []} hoy={hoy} />

      {tipos.map((t) => {
        const lista = (eventos ?? []).filter((e) => e.tipo === t);
        if (!lista.length) return null;
        return (
          <section key={t} className="stack">
            <h2 className="admin-serie">{TIPOS_PLURAL[t]}</h2>
            <div className="grid-ediciones">
              {lista.map((e) => (
                <Link key={e.id} href={`/admin/${e.slug}`} className={`card ${e.estado === 'finalizada' ? 'card--glass' : 'card--accent'} edicion-card`}>
                  <span className="mono">{e.slug}</span>
                  <strong>{e.nombre}</strong>
                  <span className="eyebrow">{ESTADOS[e.estado]}</span>
                  <span>{fechaCorta(e.inicia_en) || 'Sin fecha'}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </PageShell>
  );
}
