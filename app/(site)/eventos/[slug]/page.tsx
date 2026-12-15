import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PageShell, SubHead } from '@/components/Layout';
import { TablaPosiciones } from '@/components/TablaPosiciones';
import { Media } from '@/components/Brand';
import { Participacion, enListaSinEquipo } from '@/components/Participacion';
import { ResumenEvento } from '@/components/ResumenEvento';
import { MonitorVital } from '@/components/MonitorVital';
import { getSesion } from '@/lib/auth';
import { publicClient } from '@/lib/supabase/public';
import {
  CALIFICACIONES, ESTADOS, MODALIDADES, TIPOS, contarInscritos, esCompetencia, getEvento, getFases, getMiInscripcion, getTabla, tieneDatos,
} from '@/lib/eventos';
import { leerContenido } from '@/lib/contenido-evento';
import { fechaHora } from '@/lib/hora';
import { headHack } from '@/lib/heads';
import { HM2_SLUG, HM3_SLUG, rutaEdicion } from '@/lib/hm3';
import { APW_RUTA, APW_SLUG } from '@/lib/apiwars';
import { ALM_RUTA, ALM_SLUG } from '@/lib/lovecraft';
import { HMB_RUTA, HMB_SLUG } from '@/lib/hmb';
import { rutaTaller, tallerPorSlug } from '@/lib/hwl-talleres';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ev = await getEvento((await params).slug);
  if (!ev) return { title: 'Evento' };
  const c = leerContenido(ev.contenido);
  const title = ev.estado === 'finalizada' ? `${ev.nombre} · Resumen` : ev.nombre;
  const n = c?.resumen?.destacados?.find(([, k]) => /participantes/i.test(k))?.[0];
  const description = ev.estado === 'finalizada'
    ? [c?.subtitulo, n ? `${n} participantes` : null, 'Podio, crónica, fotos y resultados de la noche.'].filter(Boolean).join(' · ')
    : ev.descripcion ?? undefined;
  const images = ev.imagen ? [{ url: ev.imagen, width: 2000, height: 1333, alt: `Póster de ${ev.nombre}` }] : undefined;
  return {
    title, description,
    alternates: { canonical: `/eventos/${ev.slug}` },
    openGraph: { title, description, images, type: 'article', locale: 'es_MX', siteName: 'Undefined', url: `/eventos/${ev.slug}` },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images: images?.map((i) => i.url) },
  };
}

const CODIGO = { hackmethon: 'HMT', concurso: 'CON', taller: 'TLR' } as const;

/**
 * /eventos/<slug>
 *  - Evento terminado → resumen: cifras, podio, crónica, galería y resultados.
 *  - HackMeThon (con página de registro) todavía por venir → aviso y enlace a /hackmethon.
 *  - Cualquier otro evento → info e inscripción.
 */
export default async function Page({ params }: Props) {
  const ev = await getEvento((await params).slug);
  if (!ev) notFound();
  const c = leerContenido(ev.contenido);
  const head = headHack(ev.nombre, `${CODIGO[ev.tipo]}-${String(ev.numero ?? 0).padStart(2, '0')}`);
  // El HackMeThon 3 tiene su propia página (/hackmethon) hasta que termine; aquí queda su resumen después.
  if (ev.slug === HM3_SLUG && ev.estado !== 'finalizada') redirect('/hackmethon');
  // Minecraft APIs Wars vive en /apiwars mientras es Próxima; al abrir inscripciones, aquí queda su registro por equipos.
  if (ev.slug === APW_SLUG && ev.estado === 'proxima') redirect(APW_RUTA);
  // A Lovecraftian Mystery vive en /lovecraftianmystery mientras es Próxima; al abrir inscripciones, aquí queda su registro.
  if (ev.slug === ALM_SLUG && ev.estado === 'proxima') redirect(ALM_RUTA);
  // Hack My Business vive en /hackmybusiness mientras es Próxima; al abrir inscripciones, aquí queda su registro.
  if (ev.slug === HMB_SLUG && ev.estado === 'proxima') redirect(HMB_RUTA);
  // Los talleres de Hardware Labs con página propia viven en /hardwarelabs/<taller> mientras son Próximos.
  const hwl = tallerPorSlug(ev.slug);
  if (hwl && ev.estado === 'proxima') redirect(rutaTaller(hwl));
  const back = ev.tipo === 'hackmethon' ? { href: ev.slug === HM2_SLUG ? '/hackmethon2' : '/hackmethon', label: 'HackMeThon' }
    : ev.slug === APW_SLUG ? { href: APW_RUTA, label: 'APIs Wars' }
    : ev.slug === ALM_SLUG ? { href: ALM_RUTA, label: 'Lovecraftian Mystery' }
    : ev.slug === HMB_SLUG ? { href: HMB_RUTA, label: 'Hack My Business' }
    : hwl ? { href: rutaTaller(hwl), label: 'Hardware Labs' } : { href: '/eventos', label: 'Eventos' };

  if (ev.estado === 'finalizada') {
    const [fases, tabla, { data: fotos }] = await Promise.all([
      getFases(ev.id), getTabla(ev.id),
      publicClient().from('evento_fotos').select('id, url, pie').eq('evento_id', ev.id).order('orden'),
    ]);
    const asistentes = tabla.reduce((n, t) => n + t.miembros.filter((m) => m.asistio).length, 0);
    return (
      <PageShell head={head} estado="Resumen" back={back} bajada={c?.resumen?.titulo ? c.subtitulo : ev.descripcion}>
        <p className="mono muted resumen-fecha">{[fechaHora(ev.inicia_en), ev.sede].filter(Boolean).join(' · ')}</p>
        <ResumenEvento ev={ev} c={c} fases={fases} tabla={tabla} fotos={fotos ?? []} asistentes={asistentes} />
      </PageShell>
    );
  }

  if (ev.tipo === 'hackmethon' && c) {
    const inscritos = await contarInscritos(ev.id);
    return (
      <PageShell head={head} estado={ESTADOS[ev.estado]} back={back} bajada={c.subtitulo}>
        <div className="evento-portada">
          <div className="evento-portada-texto">
            {c.lema && <blockquote className="evento-lema">“{c.lema}”</blockquote>}
            {c.intro && <p className="evento-intro">{c.intro}</p>}
            <p className="exp-lede">Esta página tendrá el resumen del evento (resultados, fotos y crónica) cuando termine. El registro y toda la información están en la página del HackMeThon.</p>
            <dl className="exp-datos">
              <div><dt>Inicia</dt><dd>{fechaHora(ev.inicia_en)}</dd></div>
              {ev.sede && <div><dt>Sede</dt><dd>{ev.sede}</dd></div>}
              <div><dt>Inscritos</dt><dd>{inscritos.equipos} equipos · {inscritos.personas} personas</dd></div>
            </dl>
            <div className="row-actions"><Link className="btn btn--accent btn--lg" href={rutaEdicion(ev.slug)}>Ir al registro ▸</Link></div>
          </div>
          <MonitorVital inicio={ev.inicia_en} fin={ev.termina_en} titulo={`Paciente ${ev.numero ?? ''}.0 · ECG`} />
        </div>
      </PageShell>
    );
  }

  const sesion = await getSesion();
  const [fases, tabla, mio, conDatos, inscritos, sinEquipo] = await Promise.all([
    ev.calificacion === 'fases_tiempo' ? getFases(ev.id) : Promise.resolve([]),
    getTabla(ev.id),
    sesion ? getMiInscripcion(ev.id, sesion.perfil.id) : null,
    sesion ? tieneDatos(sesion.perfil.id) : false,
    contarInscritos(ev.id),
    sesion ? enListaSinEquipo(ev.id, sesion.perfil.id) : false,
  ]);
  const unidad = ev.modalidad === 'equipos' ? 'equipos' : 'personas';
  const ocupados = ev.modalidad === 'equipos' ? inscritos.equipos : inscritos.personas;
  const lleno = ev.cupo != null && ocupados >= ev.cupo;
  const participacion = <Participacion ev={ev} c={c} sesion={!!sesion} mio={mio} conDatos={conDatos} lleno={lleno} sinEquipo={sinEquipo} />;
  const tablaPos = esCompetencia(ev) && (tabla.length > 0 || ev.estado !== 'proxima') ? (
    <>
      <SubHead title="Tabla de posiciones" sub={ev.estado === 'en_curso' ? 'Se actualiza conforme avanzan los participantes.' : null} />
      <TablaPosiciones evento={ev} filas={tabla} fases={fases} resaltar={mio?.equipo.id} />
    </>
  ) : null;

  return (
    <PageShell
      head={head}
      estado={ESTADOS[ev.estado]}
      back={back}
      bajada={ev.descripcion}
    >
      {ev.imagen && <Media src={ev.imagen} alt={ev.nombre} className="evento-imagen" />}
      <div className="grid-edicion">
        <article className="card card--glass value">
          <span className="eyebrow">Cuándo y dónde</span>
          <div className="kv"><span className="kv-k">Tipo</span><span>{TIPOS[ev.tipo]} · {MODALIDADES[ev.modalidad]}</span></div>
          <div className="kv"><span className="kv-k">Inicia</span><span>{fechaHora(ev.inicia_en)}</span></div>
          {ev.termina_en && <div className="kv"><span className="kv-k">Termina</span><span>{fechaHora(ev.termina_en)}</span></div>}
          {ev.sede && <div className="kv"><span className="kv-k">Sede</span><span>{ev.sede}</span></div>}
          {ev.modalidad === 'equipos' && <div className="kv"><span className="kv-k">Equipos</span><span>De {ev.equipo_min} a {ev.equipo_max} integrantes</span></div>}
          <div className="kv"><span className="kv-k">Inscritos</span><span>{ocupados}{ev.cupo ? ` de ${ev.cupo}` : ''} {unidad}</span></div>
        </article>

        <article className="card card--glass value">
          {ev.calificacion === 'fases_tiempo' ? (
            <>
              <span className="eyebrow">Fases</span>
              {fases.length === 0 ? <p className="muted">Se anuncian el día del evento.</p> : (
                <ol className="fases">{fases.map((f) => <li key={f.id}><span className="mono">{String(f.orden).padStart(2, '0')}</span>{f.nombre}</li>)}</ol>
              )}
            </>
          ) : (
            <>
              <span className="eyebrow">Cómo funciona</span>
              <div className="kv"><span className="kv-k">Calificación</span><span>{CALIFICACIONES[ev.calificacion]}</span></div>
              <p>{ev.calificacion === 'puntos'
                ? 'Los organizadores capturan el puntaje de cada participante. Gana el mayor puntaje.'
                : 'Regístrate, asiste y descarga tu constancia desde tu cuenta cuando se registre tu asistencia.'}</p>
            </>
          )}
        </article>

        {participacion}
      </div>

      {tablaPos}
    </PageShell>
  );
}
