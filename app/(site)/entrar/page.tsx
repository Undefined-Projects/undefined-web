import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageShell } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { entrar } from '@/lib/actions/cuenta';
import { getSesion, safeNext } from '@/lib/auth';
import { HEAD_CUENTA } from '@/lib/heads';

export const metadata: Metadata = { title: 'Entrar' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getSesion()) redirect(next);
  return (
    <PageShell head={{ ...HEAD_CUENTA, title: 'Entrar' }} bajada="Entra para inscribirte a eventos, armar tu equipo y descargar tus constancias.">
      <div className="auth-grid">
        <ActionForm action={entrar} submit="Entrar" pending="Entrando…">
          <h2 className="form-title">Bienvenido de vuelta</h2>
          <input type="hidden" name="next" value={next} />
          <label className="field"><span>Correo</span><input name="correo" type="email" required autoComplete="email" placeholder="tu@correo.com" /></label>
          <label className="field"><span>Contraseña</span><input name="password" type="password" required autoComplete="current-password" /></label>
        </ActionForm>
        <aside className="card card--glass auth-aside">
          <span className="eyebrow">¿Primera vez?</span>
          <p>Crea tu cuenta en un minuto. Es la misma para todos los eventos: HackMeThon, concursos y talleres.</p>
          <Link className="btn btn--accent" href={`/registro?next=${encodeURIComponent(next)}`}>Crear cuenta →</Link>
        </aside>
      </div>
    </PageShell>
  );
}
