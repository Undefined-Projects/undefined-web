import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, SubHead } from '@/components/Layout';
import { ActionForm } from '@/components/ActionForm';
import { Historial } from '@/components/Historial';
import { DatosForm } from '@/components/DatosForm';
import { AvatarEditor } from '@/components/AvatarEditor';
import { createClient } from '@/lib/supabase/server';
import { actualizarPerfil, salir } from '@/lib/actions/cuenta';
import { CampoTags } from '@/components/CampoTags';
import { CuentaTabs } from '@/components/CuentaTabs';
import { TECHOS, leerDiseno } from '@/lib/mundo3d/casa';
import { requireSesion } from '@/lib/auth';
import { getEventos, getHistorial, ESTADOS, TIPOS } from '@/lib/eventos';
import { HEAD_CUENTA } from '@/lib/heads';
import { getPersona } from '@/lib/comunidad';
import { TableroInsignias } from '@/components/Insignias';
import { CompartirPerfil } from '@/components/CompartirPerfil';
import { INSIGNIAS } from '@/lib/insignias';

export const metadata: Metadata = { title: 'Tu cuenta' };

export default async function Page() {
  const { user, perfil } = await requireSesion('/cuenta');
  const supabase = await createClient();
  const [historial, eventos, { data: datos }, { data: casa }, persona] = await Promise.all([
    getHistorial(perfil.id), getEventos(), supabase.from('datos_personales').select('*').eq('perfil_id', perfil.id).maybeSingle(),
    supabase.from('casas').select('parcela, diseno').eq('perfil_id', perfil.id).maybeSingle(),
    getPersona(perfil.usuario),
  ]);
  const ganadas = persona?.insignias ?? [];
  const abiertas = eventos.filter((e) => e.estado === 'inscripciones' || e.estado === 'en_curso');
  return (
    <PageShell head={{ ...HEAD_CUENTA, title: `Hola, ${perfil.nombre.split(' ')[0]}` }} bajada={<>@{perfil.usuario} · {user.email}</>}>
      {abiertas.map((e) => (
        <div key={e.id} className="card card--accent banner">
          <div><span className="eyebrow">{TIPOS[e.tipo]} · {ESTADOS[e.estado]}</span><strong>{e.nombre}</strong></div>
          <Link className="btn btn--dark" href={datos ? `/eventos/${e.slug}` : '#datos'}>{historial.some((h) => h.evento?.slug === e.slug) ? 'Ver mi inscripción →' : datos ? 'Inscribirme →' : 'Completa tus datos ↓'}</Link>
        </div>
      ))}

      <CuentaTabs actual="cuenta" />
      <div className="grid-cuenta">
        <div className="stack">
        <DatosForm datos={datos} nombre={perfil.nombre} correo={user.email ?? ''} />
        <ActionForm action={actualizarPerfil} submit="Guardar perfil">
          <div className="form-head">
            <h2 className="form-title">Perfil público</h2>
            <span className="chip-privado chip-publico">Lo ve cualquiera</span>
          </div>
          <div className="form-row">
            <label className="field"><span>Nombre</span><input name="nombre" required maxLength={80} defaultValue={perfil.nombre} /></label>
            <label className="field"><span>Usuario</span><input name="usuario" required pattern="@?[a-zA-Z0-9_\-]{3,24}" defaultValue={perfil.usuario} /></label>
          </div>
          <div className="form-row">
            <label className="field"><span>GitHub</span><input name="github" maxLength={60} defaultValue={perfil.github ?? ''} placeholder="tu-usuario" /></label>
            <label className="field"><span>Ciudad</span><input name="ciudad" maxLength={60} defaultValue={perfil.ciudad ?? ''} placeholder="Chihuahua" /></label>
          </div>
          <label className="field"><span>Descripción</span><textarea name="bio" maxLength={280} rows={4} defaultValue={perfil.bio ?? ''} placeholder="Cuéntale a la comunidad quién eres y qué te gusta construir (máx. 280 caracteres)" /></label>
          <CampoTags inicial={perfil.intereses ?? []} />
          <label className="check">
            <input type="checkbox" name="en_mundo" defaultChecked={perfil.en_mundo} />
            <span>Aparecer en el <Link href="/comunidad">mundo de la comunidad</Link> (solo se muestra tu @usuario).</span>
          </label>
        </ActionForm>
        </div>

        <div className="stack">
          <AvatarEditor inicial={perfil.avatar} usuario={perfil.usuario} />
          <article className="card card--glass value" id="casa">
            <div className="form-head"><h2 className="form-title">Tu casita</h2><span className="chip-privado chip-publico">{casa ? `Parcela ${casa.parcela + 1}` : 'Sin construir'}</span></div>
            <p className="muted">{casa
              ? <>Tienes una casita de {leerDiseno(casa.diseno).pisos} {leerDiseno(casa.diseno).pisos === 1 ? 'piso' : 'pisos'} con techo {TECHOS[leerDiseno(casa.diseno).techoEstilo].toLowerCase()} en El Barrio del <Link href="/3d">3D World</Link>.</>
              : <>Tienes una parcela esperándote en El Barrio del <Link href="/3d">3D World</Link>. Diseña tu casita en 3D y aparecerá allá con tu @usuario.</>}</p>
            <div className="row-actions"><Link className="btn btn--accent" href="/cuenta/casita">{casa ? 'Editar mi casita →' : 'Construir mi casita →'}</Link></div>
          </article>
          <article className="card card--glass value">
            <span className="eyebrow">Tu historial</span>
            <Historial items={historial} constancias vacio="Todavía no participas en ningún evento." />
            <div className="row-actions">
              <Link className="text-link text-link--light" href={`/hackers/${perfil.usuario}`}>Ver mi perfil público →</Link>
              <Link className="text-link text-link--light" href="/comunidad">Ver la comunidad →</Link>
            </div>
          </article>
          <article className="card card--glass value">
            <span className="eyebrow">Tus insignias · {ganadas.length} de {INSIGNIAS.length}</span>
            <TableroInsignias ganadas={ganadas} todas />
            <CompartirPerfil usuario={perfil.usuario} nombre={perfil.nombre} propio />
          </article>
          <div className="card card--glass value row-actions">
            {perfil.es_admin && <Link className="btn btn--accent" href="/admin">Panel de organizadores</Link>}
            <form action={salir}><button className="btn btn--ghost" type="submit">Cerrar sesión</button></form>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
