import type { Metadata } from 'next';
import Link from 'next/link';
import './hmb.css';
import { Calle } from '@/components/hmb/Calle';
import { Ficha } from '@/components/hmb/Ficha';
import { fuentesHMB } from '@/components/hmb/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { MODALIDADES } from '@/lib/eventos';
import { getHMB } from '@/lib/hmb';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Hack My Business',
  description:
    'Tres talleres de ciberseguridad y un mini concurso de Undefined: aprende a encontrar los huecos de seguridad de un negocio antes que alguien más. Desde cero, con tu laptop.',
};

/** Temario de los talleres. */
const RUTA = [
  {
    n: '01', tipo: 'Taller', titulo: 'Lo que ve un atacante',
    texto: 'Antes de entrar, se observa. Descubre cuánto revela un negocio sin darse cuenta: su página, sus redes, sus servicios expuestos.',
    temas: ['Superficie de ataque', 'Información pública (OSINT)', 'Escaneo de puertos y servicios'],
  },
  {
    n: '02', tipo: 'Taller', titulo: 'Contraseñas y personas',
    texto: 'La puerta más fácil casi nunca es técnica. Entiende cómo caen las cuentas y cómo se protegen.',
    temas: ['Contraseñas débiles y filtradas', 'Phishing e ingeniería social', 'Segundo factor (2FA)'],
  },
  {
    n: '03', tipo: 'Taller', titulo: 'Cerrar las puertas',
    texto: 'Encontrar el hueco es la mitad del trabajo. La otra mitad es arreglarlo y explicárselo al dueño.',
    temas: ['Wifi y red del local', 'Fallas web comunes', 'Cómo escribir un reporte'],
  },
];

const HALLAZGOS = [
  { zona: 'Wifi para clientes', texto: 'La misma red para clientes, cámaras y caja registradora.', sello: 'Crítico' },
  { zona: 'Página web', texto: 'Un panel de administración que cualquiera puede encontrar.', sello: 'Alto' },
  { zona: 'Punto de venta', texto: 'Usuario "admin", contraseña de fábrica, nunca actualizado.', sello: 'Crítico' },
  { zona: 'Correo del dueño', texto: 'Un correo urgente del "banco" que nadie verificó.', sello: 'Alto' },
  { zona: 'Respaldos', texto: 'Todo en una sola computadora. Si falla, se pierde.', sello: 'Medio' },
  { zona: 'Cámaras', texto: 'Visibles desde internet con la contraseña de siempre.', sello: 'Alto' },
];

const SESION: Linea[] = [
  { ms: 22, partes: [['p', '$'], ['', ' nmap -sV tu-negocio.local']] },
  { ms: 6, partes: [['d', 'PORT     STATE  SERVICE']] },
  { ms: 6, partes: [['', '22/tcp   open   ssh']] },
  { ms: 6, partes: [['', '80/tcp   open   http']] },
  { ms: 6, partes: [['r', '3306/tcp open   mysql   ← no debería verse']] },
  { ms: 22, partes: [['p', '$'], ['', ' curl tu-negocio.local/admin']] },
  { ms: 8, partes: [['r', '200 OK · panel de administración sin contraseña']] },
  { ms: 4, partes: [] },
  { ms: 10, partes: [['g', '# hallazgo 1 de 6 · se reporta, no se explota']] },
];

/**
 * /hackmybusiness — Hack My Business: 3 talleres de ciberseguridad y un mini concurso.
 * La idea: auditar un negocio ficticio ("Tu negocio") como lo haría un atacante, para aprender a protegerlo.
 * El fondo (components/hmb/Calle) es una calle de negocios que se van protegiendo con el scroll y un
 * medidor muestra el nivel de seguridad. Sede, fechas, modalidad y estado salen del evento
 * "hack-my-business" (se editan en /admin); lo que falte dice "por definir".
 * El registro está en /hackmybusiness/registro.
 */
export default async function Page() {
  const ev = await getHMB();
  const abiertas = ev?.estado === 'inscripciones';
  const sede = ev?.sede ?? null;
  const modalidad = abiertas && ev ? MODALIDADES[ev.modalidad] : null;
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = '/hackmybusiness/registro';

  return (
    <div className={`hmb ${fuentesHMB}`}>
      <Calle medidor />

      <section className="hmb-sec hmb-portada" id="inicio">
        <div className="hmb-wrap">
          <div className="hmb-org">
            <div className="hmb-org-logos">
              <img src="/apiwars/undefined-events.webp" alt="undefined_events" width={228} height={40} />
              <span className="hmb-org-con"><span aria-hidden="true">×</span><img src="/aliados/startup-chihuahua-blanco.webp" alt="Startup Chihuahua" width={154} height={40} /></span>
            </div>
          </div>
          <p className="hmb-kick">Presenta · 3 talleres de ciberseguridad + mini concurso</p>
          <h1>
            <img className="hmb-logo" src="/hmb/hmb-logo-horizontal.webp" alt="Hack My Business · talleres de ciberseguridad" width={636} height={188} />
            <i>Piensa como atacante. Protege como dueño.</i>
          </h1>
          <p className="hmb-lead">Una tiendita de barrio tiene página web, wifi para clientes, punto de venta y un dueño que contesta todos sus correos. También tiene huecos. En tres talleres aprendes a encontrarlos como lo haría un atacante, y en el mini concurso lo demuestras.</p>
          <div className="hmb-fila">
            <Link className="hmb-boton" href={registro}>{abiertas ? 'Inscribirme' : 'Quiero entrar'}</Link>
            <a className="hmb-boton hmb-boton--2" href="#ruta">Ver los talleres</a>
          </div>
          <div className="hmb-chips">
            <span><b>3</b> talleres prácticos</span>
            <span>+ <b>mini concurso</b></span>
            <span>Nivel · <b>desde cero</b></span>
          </div>
          <div className="hmb-fecha">
            <p>Próximas fechas</p>
            <p className="hmb-fecha-n">{fechas ?? 'Por anunciar'}</p>
          </div>
        </div>
      </section>

      <section className="hmb-sec hmb-banda" id="negocio">
        <div className="hmb-wrap hmb-caso">
          <div className="hmb-panel">
            <p className="hmb-kick">&gt; orden de trabajo</p>
            <h2>Te contrataron para entrar.</h2>
            <p style={{ marginTop: 18 }}>El dueño de <b>Tu negocio</b> quiere saber qué tan expuesto está. Su sobrino le hizo la página, el wifi lo instaló el del internet y las contraseñas son las mismas desde que abrió. Tu trabajo: revisar todo con permiso, encontrar lo que está mal y explicarle cómo arreglarlo.</p>
            <p>Así trabaja una auditoría de seguridad real. En los talleres practicas cada paso sobre un negocio ficticio, montado para el evento, con sus propios sistemas y sus propios errores.</p>
            <p className="hmb-regla"><b>Regla de oro:</b> solo se ataca lo que es parte del evento. Fuera de él, revisar sistemas ajenos sin permiso es un delito; aquí aprendes a hacerlo con autorización y a reportarlo.</p>
          </div>
          <div className="hmb-term">
            <div className="hmb-term-barra"><span>auditor@tu-negocio:~</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={SESION} etiqueta="Ejemplo de una auditoría: escanear los servicios del negocio y encontrar un panel expuesto" />
          </div>
        </div>
      </section>

      <section className="hmb-sec hmb-banda" id="ruta">
        <div className="hmb-wrap">
          <div className="hmb-panel hmb-intro">
            <h2>Tres talleres. Un negocio. Cero excusas.</h2>
            <p className="hmb-sub">Cada taller agrega una herramienta a tu caja. Al final, en el mini concurso, auditas el negocio completo contra reloj.</p>
          </div>
          <ol className="hmb-ruta">
            {RUTA.map((r) => (
              <li key={r.n} className="hmb-paso-ruta">
                <span className="hmb-n">{r.n}</span>
                <span className="hmb-kick">{r.tipo}</span>
                <h3>{r.titulo}</h3>
                <p>{r.texto}</p>
                <ul>{r.temas.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
            <li className="hmb-paso-ruta final">
              <span className="hmb-n">!</span>
              <span className="hmb-kick">Cierre</span>
              <h3>Mini concurso</h3>
              <p>Retos tipo CTF sobre el negocio: cada hueco que encuentras y reportas suma puntos en un marcador en vivo.</p>
              <ul><li>Después de los 3 talleres</li><li>Marcador en vivo</li><li>Banderas y hallazgos</li></ul>
            </li>
          </ol>
        </div>
      </section>

      <section className="hmb-sec hmb-banda" id="hallazgos">
        <div className="hmb-wrap">
          <div className="hmb-exp-top hmb-panel">
            <h2>Reporte preliminar</h2>
            <p>Seis problemas que tiene casi cualquier negocio pequeño. Vas a aprender a encontrarlos y a cerrarlos.</p>
          </div>
          <div className="hmb-hallazgos">
            {HALLAZGOS.map((h, i) => (
              <article key={h.zona} className="hmb-hallazgo">
                <span className="n">Hallazgo {String(i + 1).padStart(2, '0')}</span>
                <span className={`hmb-sello ${h.sello === 'Crítico' ? 'critico' : h.sello === 'Alto' ? 'alto' : 'medio'}`}>{h.sello}</span>
                <h3>{h.zona}</h3>
                <p>{h.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="hmb-sec hmb-banda" id="ficha">
        <div className="hmb-wrap hmb-cta">
          <div className="hmb-panel">
            <h2>¿Tu negocio aguantaría?</h2>
            <p className="hmb-sub" style={{ fontSize: 19, marginTop: 18 }}>No necesitas experiencia en ciberseguridad: los talleres empiezan desde cero y cada uno construye sobre el anterior. Solo trae tu laptop y curiosidad por saber cómo se rompen las cosas para poder protegerlas.</p>
            <p className="hmb-sub">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
            <div className="hmb-org hmb-org--firma">
              <small>Organizan</small>
              <div className="hmb-org-logos">
                <img src="/apiwars/undefined-events.webp" alt="undefined_events" width={297} height={52} />
                <span className="hmb-org-con"><span aria-hidden="true">×</span><img src="/aliados/startup-chihuahua-blanco.webp" alt="Startup Chihuahua" width={200} height={52} /></span>
              </div>
            </div>
          </div>
          <Ficha sede={sede} modalidad={modalidad} fechas={fechas}>
            <Link className="hmb-boton" href={registro}>{abiertas ? 'Ir al registro' : 'Crear mi cuenta · El registro abre pronto'}</Link>
          </Ficha>
        </div>
      </section>
    </div>
  );
}
