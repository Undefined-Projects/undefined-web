'use client';
import { startTransition, useActionState, type ReactNode } from 'react';
import type { FormState } from '@/lib/actions/cuenta';

/** Formulario conectado a una acción de servidor: muestra "enviando…", errores y confirmaciones. */
export function ActionForm({ id, action, children, submit, pending = 'Guardando…', className = 'card card--light form', btn = 'btn btn--dark' }: {
  id?: string;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: ReactNode;
  submit: string;
  pending?: string;
  className?: string;
  btn?: string;
}) {
  const [state, run, busy] = useActionState(action, undefined);
  return (
    // Se envía con onSubmit (no con `action`) para que React no vacíe los campos al responder:
    // si hay un error, la persona corrige sin volver a escribir todo.
    <form
      id={id}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
    >
      {children}
      <div className="form-actions">
        <button className={btn} type="submit" disabled={busy}>{busy ? pending : submit}</button>
        <p className={`form-status${state?.error ? ' form-status--error' : ''}`} role="status">{state?.error ?? state?.ok}</p>
      </div>
    </form>
  );
}
