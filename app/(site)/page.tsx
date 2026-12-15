// Se regenera cada hora para que los eventos pasen solos de "próximos" a "pasados".
export const revalidate = 3600;

import { SECTIONS } from '@/lib/sections';
import { getEquipo, getSitio, getAliados } from '@/lib/content';
import { INSTAGRAM, INSTAGRAM_USUARIO } from '@/lib/sections';
import { TileEnlace } from '@/components/Tile';
import { getAgenda, getEvento } from '@/lib/eventos';
import { leerContenido } from '@/lib/contenido-evento';
import { publicClient } from '@/lib/supabase/public';
import { diaLocal, hora } from '@/lib/hora';
import { dia, mes } from '@/lib/format';
import { HeroCarousel, type HeroEvent } from '@/components/HeroCarousel';
import { HWL_RUTA, TALLERES_HWL } from '@/lib/hwl-talleres';
import { PixelAvatar } from '@/components/PixelAvatar';
import { Tile } from '@/components/Tile';
import { Footer } from '@/components/Layout';

/**
 * Foto del equipo a su tamaño real (40px, con versión 2x) en vez del original de 800px, usando el optimizador de imágenes de Next.
 * Se arma la URL a mano (y no con next/image) para no sumar JavaScript al navegador por ocho miniaturas.
 */
const miniatura = (src: string) => {
  const url = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
  return { src: url(96), srcSet: `${url(48)} 1x, ${url(96)} 2x`, width: 40, height: 40, loading: 'lazy' as const, decoding: 'async' as const };
};

export default async function Home() {
  const [sitio, eventos, equipo, aliados, hm2] = await Promise.all([
    getSitio(), getAgenda(), getEquipo(), getAliados(), getEvento('hackmethon-2'),
  ]);
  // Pantalla de comunidad del carrusel: algunos avatares públicos.
  const { data: gente } = await publicClient().from('perfiles')
    .select('usuario, avatar').eq('en_mundo', true).not('avatar', 'is', null)
    .order('creado_en', { ascending: false }).limit(12);
  const comunidad = { avatares: (gente ?? []).map((g) => ({ usuario: g.usuario, avatar: g.avatar })) };
  // Acceso directo al resumen del HackMeThon 2.0 (tercera pantalla del carrusel).
  const hm2c = leerContenido(hm2?.contenido);
  const resumen = hm2 && hm2.estado === 'finalizada' ? {
    slug: hm2.slug, nombre: hm2.nombre, subtitulo: hm2c?.subtitulo ?? null, imagen: hm2c?.carrusel ?? hm2.imagen, ilustracion: !!hm2c?.carrusel,
    fecha: `${dia(diaLocal(hm2.inicia_en))} ${mes(diaLocal(hm2.inicia_en))}`,
    cifras: (hm2c?.resumen?.destacados ?? []).filter(([, k]) => !/registrad/i.test(k)).slice(0, 3),
  } : null;
  // Carrusel: los eventos destacados en /admin; si no hay, todos los próximos (hasta 5). Los talleres de
  // Hardware Labs van juntos en una sola pantalla que lleva al índice de la serie (/hardwarelabs).
  const destacados = eventos.proximos.filter((e) => e.destacado).slice(0, 3);
  const esHWL = (slug: string) => TALLERES_HWL.some((t) => t.slug === slug);
  const hwl = eventos.proximos.filter((e) => esHWL(e.slug));
  const aHero = (e: (typeof eventos.proximos)[number]): HeroEvent => ({
    slug: e.slug, nombre: e.nombre, dia: dia(diaLocal(e.inicia_en)), mes: mes(diaLocal(e.inicia_en)),
    hora: e.inicia_en ? hora(e.inicia_en) : null, lugar: e.sede, descripcion: e.descripcion, abiertas: e.estado === 'inscripciones',
    ilustracion: leerContenido(e.contenido)?.carrusel ?? null,
  });
  const serieHWL: HeroEvent[] = hwl.length ? [{
    slug: 'hardwarelabs', nombre: 'Hardware Labs', href: HWL_RUTA,
    dia: dia(diaLocal(hwl[0].inicia_en)), mes: mes(diaLocal(hwl[0].inicia_en)),
    lugar: `${hwl.length} talleres de hardware`, abiertas: false, ilustracion: '/images/eventos/hwl-esp32.webp',
  }] : [];
  const heroEventos = (destacados.length
    ? destacados.map(aHero)
    : [...eventos.proximos.filter((e) => !esHWL(e.slug)).map(aHero), ...serieHWL]).slice(0, 5);
  const S = SECTIONS;
  const row = (a: string, b: string, key: string) => (
    <div className="row" key={key}><span className="row-a">{a}</span><span className="row-b mono">{b}</span></div>
  );

  return (
    <div className="home">
      <header className="home-header">
        <p className="home-sys">» Terminal Undefined · Chihuahua<br />» Estado: en línea · Sesión pública</p>
        <span className="home-hint">
          <span className="only-hover">Pasa el cursor sobre cada bloque ↘</span>
          <span className="only-touch">Toca cada bloque</span>
        </span>
      </header>

      <main className="bento">
        <div className="bento-hero">
          <HeroCarousel tagline={sitio.tagline} comunidad={comunidad} eventos={heroEventos} resumen={resumen} />
        </div>

        <Tile area="nos" lines={S[1].lines} glyph="nosotros" href={S[1].path}>
          <p className="tile-lema">Bajo construcción</p>
          <p>Estamos escribiendo esta sección. Muy pronto, la historia de Undefined.</p>
        </Tile>

        {/* Misión y visión desactivada por ahora: su lugar es la Comunidad. */}
        <Tile area="mis" lines={S[2].lines} glyph="comunidad" href={S[2].path}>
          <p className="tile-lema">Crea tu cuenta, diseña tu avatar de pixel y forma parte del mundo de Undefined.</p>
          {comunidad.avatares.length > 0 && (
            <div className="mini-avatares">{comunidad.avatares.map((a) => <PixelAvatar key={a.usuario} avatar={a.avatar} usuario={a.usuario} size={36} round={false} />)}</div>
          )}
        </Tile>

        {/* Nuestro trabajo desactivado por ahora: la ficha lleva al Undefined 3D World. */}
        <Tile area="tra" lines={S[3].lines} glyph="mundo3d" href={S[3].path} linkLabel="Entrar al mundo →">
          <p>La linterna de un faro en medio del océano, en plena tormenta. Mira por los vidrios, recorre el sitio o baja al islote.</p>
        </Tile>

        <Tile area="eve" lines={S[4].lines} glyph="eventos" href={S[4].path} variant="accent">
          <p className="tile-lema">Eventos de lógica y programación para todas las edades</p>
          <div className="rows">{eventos.proximos.slice(0, 2).map((e) => row(e.nombre, `${dia(diaLocal(e.inicia_en))} ${mes(diaLocal(e.inicia_en))}`, e.slug))}</div>
        </Tile>

        {/* Noticias desactivada por ahora: la ficha lleva directo al Instagram del club. */}
        <TileEnlace area="not" lines={S[5].lines} glyph="instagram" href={INSTAGRAM} sub={INSTAGRAM_USUARIO} />

        <Tile area="equ" lines={S[6].lines} glyph="equipo" href={S[6].path}>
          <div className="mini-people">
            {equipo.map((p) => (
              <div key={p.slug} className="mini-person">
                {p.foto ? <img {...miniatura(p.foto)} alt="" /> : <span className="mini-avatar" />}
                <div><strong>{p.nombre}</strong><small>{p.rol}</small></div>
              </div>
            ))}
          </div>
        </Tile>

        <Tile area="ali" lines={S[7].lines} glyph="aliados" href={S[7].path}>
          <div className="mini-logos">
            {aliados.slice(0, 6).map((a) => (a.logo ? <img key={a.slug} src={a.logo} alt={a.nombre} loading="lazy" decoding="async" /> : <span key={a.slug} className="mini-logo mono">[logo]</span>))}
          </div>
        </Tile>

        <Tile area="con" lines={S[8].lines} glyph="contacto" href={S[8].path} variant="light">
          <strong className="contact-mail">{sitio.correo}</strong>
          <div className="mono contact-socials">
            {sitio.instagram && <a href={sitio.instagram} target="_blank" rel="noreferrer">Instagram</a>}
            {sitio.linkedin && <a href={sitio.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
            {sitio.whatsapp && <span>{sitio.whatsapp}</span>}
          </div>
          <a className="btn btn--accent" href={`mailto:${sitio.correo}`}>Escríbenos</a>
        </Tile>
      </main>

      <Footer ciudad={sitio.ciudad} />
    </div>
  );
}
