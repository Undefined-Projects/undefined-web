import type { Metadata } from 'next';
import Link from 'next/link';
import './hm3.css';
import { FondoAbisal } from '@/components/hm3/FondoAbisal';
import { Digitos } from '@/components/hm3/Digitos';
import { Galeria, type Captura } from '@/components/hm3/Galeria';
import { fuentesHM3 } from '@/components/hm3/fuentes';
import { getHM3 } from '@/lib/hm3';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'HackMeThon 3: Below Surface',
  description: 'Expedición Fosa 09: un juego cooperativo de submarinos abisales para equipos de 3. Regístrate con tu cuenta de Undefined.',
};

const CAPTURAS: Captura[] = [
  { src: '/hackmethon-3/exterior1.webp', alt: 'El submarino FOSA-09 posado en el fondo con los focos de proa encendidos', pie: 'EN JUEGO · FONDEADOS A 8,420 m' },
  { src: '/hackmethon-3/cabina.webp', alt: 'Cubierta principal del submarino vista desde popa, con el radar y los monitores de estado', pie: 'EN JUEGO · CUBIERTA PRINCIPAL' },
  { src: '/hackmethon-3/exterior2.webp', alt: 'Costado del submarino entre corales abisales, con portillas iluminadas', pie: 'EN JUEGO · CORALES ABISALES' },
  { src: '/hackmethon-3/sotano.webp', alt: 'Sala de máquinas en el sótano, con válvulas de vapor, reactor y turbina', pie: 'EN JUEGO · SÓTANO Y REACTOR' },
  { src: '/hackmethon-3/popa.webp', alt: 'Popa de la cabina con el traje de buzo junto a la esclusa', pie: 'EN JUEGO · TRAJE DE BUZO Y ESCLUSA' },
  { src: '/hackmethon-3/exterior3.webp', alt: 'El submarino visto desde babor con el haz de los focos atravesando el agua', pie: 'EN JUEGO · EXTERIOR, BABOR' },
];

const ESTACIONES = [
  { est: 'EST. 1', tono: 'ÁMBAR', nombre: 'BASE DE DATOS', texto: 'Microfichas, cintas magnéticas y tablas de calibración. Aquí están los códigos que los demás necesitan.' },
  { est: 'EST. 2', tono: 'VERDE', nombre: 'TERMINAL', texto: 'Consola de comandos, palancas y el control del submarino: flechas para pilotar y [X] para fondear.' },
  { est: 'EST. 3', tono: 'SONAR', nombre: 'PANTALLA', texto: 'Radar de la fosa, cámara externa, osciloscopio y manómetro. Ve los ecos dorados antes que nadie.' },
  { est: 'SÓTANO', tono: 'POPA', nombre: 'TRAJE Y REACTOR', texto: 'Baja a reactivar el reactor, sella fugas con la llave inglesa o sal por la esclusa a soldar el casco.' },
];

const ECOS: [string, string][] = [['30%', '28%'], ['68%', '22%'], ['76%', '62%'], ['42%', '74%'], ['20%', '56%']];
const POR_DEFINIR = 'POR DEFINIR';

/**
 * /hackmethon — HackMeThon 3 · Below Surface.
 * La página entera es una inmersión: el fondo (components/hm3/FondoAbisal) baja con el scroll hasta tocar el lecho.
 * Fecha, sede, cupo y estado salen del evento "hackmethon-3" (se editan en /admin); lo que falte dice "por definir".
 * El HackMeThon 2 vive ahora en /hackmethon2.
 */
export default async function Page() {
  const ev = await getHM3();
  const abiertas = ev?.estado === 'inscripciones';
  const fecha = ev?.inicia_en ? fechaCorta(ev.inicia_en).toUpperCase() : null;
  const sede = ev?.sede?.toUpperCase() ?? null;
  const cupo = ev?.cupo ? `${ev.cupo} EQUIPOS` : null;
  const llamada = abiertas ? 'INSCRIBIRME' : 'CREAR MI CUENTA';

  return (
    <div className={`hm3 ${fuentesHM3}`}>
      <FondoAbisal medidor />

      <section className="hm3-sec hm3-portada" id="inicio">
        <div className="hm3-wrap">
          <div className="hm3-heroe">
            <div className="hm3-firma">HackMeThon 3</div>
            <h1>BELOW<br />SURFACE</h1>
            <p className="hm3-tag">Expedición Fosa 09 · Equipos de 3 tripulantes</p>
            <div className="hm3-caja hm3-tarjeta">
              <div className="hm3-barra"><span><span className="hm3-led" />SUB-OS V4.09</span><span>TERMINAL DE ABORDAJE</span></div>
              <Digitos texto="2027" />
              <p className="hm3-grabado">{fecha ?? 'SEMANA DE LA CHIHUAHUA TECH WEEK'}</p>
              <dl className="hm3-datos">
                <dt>EQUIPOS</dt><dd>3 TRIPULANTES</dd>
                <dt>SEDE</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
              </dl>
              <div className="hm3-acciones">
                <Link className="hm3-boton" href="/hackmethon/registro">{abiertas ? 'INSCRIBIRME' : 'REGISTRO'}</Link>
                <a className="hm3-boton hm3-boton--2" href="#mision">VER MISIÓN</a>
              </div>
            </div>
            <div className="hm3-org"><small>ORGANIZA</small><img className="hm3-logo" src="/apiwars/undefined-events.webp" alt="undefined_events" width={228} height={40} /></div>
          </div>
        </div>
        <a className="hm3-baja" href="#mision">▼ DESPLAZA PARA SUMERGIRTE</a>
      </section>

      <section className="hm3-sec hm3-hondo" id="mision">
        <div className="hm3-wrap hm3-mision">
          <div>
            <p className="hm3-kick">&gt; BITÁCORA DE MISIÓN</p>
            <h2>Un submarino por equipo. Una fosa para todos.</h2>
            <p className="hm3-lead">Cada equipo tripula su propio submarino y desciende a la Fosa 09. Navegan a ciegas guiados por el radar, fondean junto a los ecos dorados y salen en traje de buzo a recuperar los tesoros del fondo.</p>
            <p className="hm3-lead">No están solos: los demás submarinos pueden cortarles la luz, romperles las tuberías o dañarles el casco desde su panel de Guerra Electrónica. Ganar exige hablar rápido, repartir roles y reparar bajo presión.</p>
          </div>
          <div className="hm3-cifras">
            <div><Digitos texto="3" /><span>TRIPULANTES POR EQUIPO</span></div>
            <div><Digitos texto="5" /><span>TESOROS EN LA FOSA</span></div>
            <div><Digitos texto="3" /><span>ESTACIONES DE MANDO</span></div>
            <div><Digitos texto="8,420" /><span>METROS DE PROFUNDIDAD</span></div>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="estaciones">
        <div className="hm3-wrap">
          <div className="hm3-est-top">
            <div>
              <p className="hm3-kick">&gt; DENTRO DE LA CABINA</p>
              <h2>Nadie ve todo. Todos ven algo.</h2>
              <p className="hm3-lead">Tres tripulantes, tres consolas dispuestas en U. Desde cada una se alcanzan a ver las otras dos, pero cada quien solo controla la suya: la información viaja de voz en voz.</p>
            </div>
            <figure style={{ margin: 0 }}>
              <div className="hm3-shot"><img src="/hackmethon-3/estaciones.webp" alt="Consolas Base de Datos y Terminal dentro de la cabina del submarino" loading="lazy" width={1280} height={720} /></div>
              <figcaption className="hm3-pie">EN JUEGO · BASE DE DATOS Y TERMINAL</figcaption>
            </figure>
          </div>
          <div className="hm3-estaciones">
            {ESTACIONES.map((e) => (
              <div key={e.nombre} className="hm3-caja">
                <div className="hm3-barra"><span><span className="hm3-led" />{e.est}</span><span>{e.tono}</span></div>
                <h3>{e.nombre}</h3>
                <p>{e.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="tesoros">
        <div className="hm3-wrap hm3-tesoros">
          <div>
            <p className="hm3-kick">&gt; OBJETIVO DE LA EXPEDICIÓN</p>
            <h2>Cinco tesoros yacen en la Fosa 09.</h2>
            <p className="hm3-lead">El sonar detecta cinco ecos dorados repartidos por el fondo. Encuéntralos con el radar, fondea junto a cada uno y sal a recuperarlos antes que los demás submarinos.</p>
            <p className="hm3-lead">Qué son y cómo se consiguen, lo descubrirán allá abajo.</p>
          </div>
          <div className="hm3-caja">
            <div className="hm3-barra"><span><span className="hm3-led" />SONAR</span><span>5 ECOS DORADOS</span></div>
            <div className="hm3-sonar" aria-hidden="true">
              <div className="hm3-barrido" />
              {ECOS.map(([x, y], i) => <i key={i} className="hm3-eco" style={{ left: x, top: y, animationDelay: `${-0.6 * (i + 1) - (i % 2) * 1.4}s` }} />)}
            </div>
            <ol className="hm3-ecos">
              {[1, 2, 3, 4, 5].map((n) => <li key={n}><b>T-0{n}</b><span>SEÑAL DETECTADA · ???</span></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="capturas">
        <div className="hm3-wrap hm3-galeria-head">
          <div><p className="hm3-kick">&gt; CÁMARA EXTERNA</p><h2>Capturas del juego</h2></div>
        </div>
        <Galeria capturas={CAPTURAS} />
      </section>

      <section className="hm3-sec hm3-hondo" id="registro">
        <div className="hm3-wrap hm3-cta">
          <div>
            <p className="hm3-kick">&gt; FICHA DE EXPEDICIÓN</p>
            <h2>Arma tu tripulación de tres y regístrala.</h2>
            <p className="hm3-lead">Te registras con tu cuenta de Undefined, la misma para todos los eventos. Primero te inscribes tú; luego eliges tu equipo de la lista y escribes la clave que te compartió su capitán, o fundas el tuyo.</p>
            <p className="hm3-lead">Cada tripulante juega desde su laptop, así que no se comparten computadoras.</p>
            <div className="hm3-org hm3-org--firma"><small>ORGANIZA LA EXPEDICIÓN</small><img className="hm3-logo" src="/apiwars/undefined-events.webp" alt="undefined_events" width={297} height={52} /></div>
          </div>
          <div className="hm3-caja">
            <div className="hm3-barra"><span><span className="hm3-led" />FICHA</span><span>FOSA 09</span></div>
            <dl className="hm3-datos">
              <dt>CUÁNDO</dt><dd>{fecha ?? 'SEMANA DE LA CHIHUAHUA TECH WEEK 2027'}</dd>
              <dt>SEDE</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
              <dt>CUPO</dt><dd className={cupo ? undefined : 'tbd'}>{cupo ?? POR_DEFINIR}</dd>
              <dt>EQUIPO</dt><dd>3 TRIPULANTES, NI MÁS NI MENOS</dd>
            </dl>
            <ul className="hm3-req">
              <li>UNA LAPTOP POR PERSONA (OBLIGATORIO)</li>
              <li>NAVEGADOR GOOGLE CHROME O MOZILLA FIREFOX</li>
            </ul>
            <Link className="hm3-boton" href="/hackmethon/registro">{abiertas ? 'IR AL REGISTRO' : `${llamada} · EL REGISTRO ABRE PRONTO`}</Link>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-fondo" aria-label="Fondo de la fosa">
        <div className="hm3-wrap">
          <div className="hm3-caja">
            <div className="hm3-barra"><span><span className="hm3-led" />SONDA</span><span>8,420 m</span></div>
            <Digitos texto="8,420" />
            <h3>CONTACTO CON EL FONDO</h3>
            <p>Patines asentados en el lecho de la Fosa 09. Eco dorado en el haz de proa: hay un tesoro a la vista.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
