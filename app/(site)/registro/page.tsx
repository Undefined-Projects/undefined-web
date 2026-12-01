import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageShell } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { registrar } from '@/lib/actions/cuenta';
import { getSesion, safeNext } from '@/lib/auth';
import { HEAD_CUENTA } from '@/lib/heads';

export const metadata: Metadata = { title: 'Crear cuenta' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getSesion()) redirect(next);
  return (
    <PageShell head={{ ...HEAD_CUENTA, title: 'Crear cuenta' }} bajada="Una sola cuenta para todos los eventos de Undefined: tu historial se va sumando.">
      <div className="auth-grid">
        <ActionForm action={registrar} submit="Crear cuenta" pending="Creando…">
          <h2 className="form-title">Únete a Undefined</h2>
          <input type="hidden" name="next" value={next} />
          <div className="form-row">
            <label className="field"><span>Nombre</span><input name="nombre" required maxLength={80} autoComplete="name" placeholder="Tu nombre" /></label>
            <label className="field"><span>Usuario</span><input name="usuario" required pattern="@?[a-zA-Z0-9_\-]{3,24}" maxLength={25} autoComplete="username" placeholder="@hacker" /></label>
          </div>
          <label className="field"><span>Correo</span><input name="correo" type="email" required autoComplete="email" placeholder="tu@correo.com" /></label>
          <label className="field"><span>Contraseña</span><input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Mínimo 8 caracteres" /></label>
        </ActionForm>
        <aside className="card card--glass auth-aside">
          <span className="eyebrow">¿Ya tienes cuenta?</span>
          <p>Entra con tu correo y contraseña.</p>
          <Link className="btn btn--outline-light" href={`/entrar?next=${encodeURIComponent(next)}`}>Entrar →</Link>
        </aside>
      </div>
    </PageShell>
  );
}
