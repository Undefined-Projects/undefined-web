import type { Metadata } from 'next';
import Link from 'next/link';
import '../hwl.css';
import { Ficha } from '@/components/hwl/Ficha';
import { Organizan } from '@/components/hwl/Organizan';
import { Placa } from '@/components/hwl/Placa';
import { Serie } from '@/components/hwl/Serie';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { getTallerHWL, rutaTaller, tallerHWL } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'ESP32 para principiantes · Hardware Labs',
  description:
    'Taller 01 de Hardware Labs: tu primer microcontrolador desde cero. Programa un ESP32, enciende LEDs, lee sensores y conéctalo a WiFi. Sin experiencia previa.',
};

const PASOS = [
  {
    n: '01', titulo: 'Programa tu primera placa',
    texto: 'Instalas el entorno, conectas el ESP32 por USB y subes tu primer programa. Ver parpadear el LED de la placa es el "hola mundo" del hardware.',
    temas: ['Entorno Arduino', 'Subir un programa', 'Monitor serie'],
  },
  {
    n: '02', titulo: 'LEDs y sensores',
    texto: 'Sales de la placa a la protoboard: enciendes LEDs con resistencias y lees un sensor para que tu código reaccione al mundo real.',
    temas: ['Protoboard y resistencias', 'Pines digitales', 'Leer un sensor'],
  },
  {
    n: '03', titulo: 'Conéctala a WiFi',
    texto: 'El ESP32 trae WiFi integrado. Lo conectas a la red y lo controlas desde tu celular: tu primer paso hacia el internet de las cosas.',
    temas: ['Conexión WiFi', 'Un servidor en la placa', 'Control desde el navegador'],
  },
];

const KIT = [
  { icono: 'placa', nombre: 'Placa ESP32', texto: 'El microcontrolador con WiFi y Bluetooth que vas a programar.' },
  { icono: 'protoboard', nombre: 'Protoboard', texto: 'Para armar circuitos sin soldar nada.' },
  { icono: 'leds', nombre: 'LEDs', texto: 'Tu primera salida: luz que controlas con código.' },
  { icono: 'resistencias', nombre: 'Resistencias', texto: 'Cuidan que los LEDs no se quemen.' },
  { icono: 'sensor', nombre: 'Un sensor', texto: 'Para que la placa mida algo del mundo real.' },
  { icono: 'usb', nombre: 'Cable USB', texto: 'Alimenta la placa y sube tus programas.' },
  { icono: 'laptop', nombre: 'Tu laptop', texto: 'Con Windows, macOS o Linux. Ahí escribes el código.' },
];

const SERIAL: Linea[] = [
  { ms: 22, partes: [['p', '>'], ['', ' subiendo programa al ESP32…']] },
  { ms: 6, partes: [['d', 'Escribiendo en 0x00010000… (100 %)']] },
  { ms: 6, partes: [['d', 'Reiniciando la placa por RTS']] },
  { ms: 4, partes: [] },
  { ms: 10, partes: [['', 'rst:0x1 (POWERON_RESET)']] },
  { ms: 12, partes: [['g', 'WiFi conectado · IP 192.168.0.42']] },
  { ms: 12, partes: [['g', 'LED 2: ON']] },
  { ms: 12, partes: [['p', 'Hola, Undefined!']] },
];

/**
 * /hardwarelabs/esp32 — Hardware Labs · Taller 01: ESP32 para principiantes.
 * El fondo (components/hwl/Placa) es una placa de circuito que se energiza con el scroll, con un medidor
 * de arranque. Fecha, sede, cupo y estado salen del evento "hwl-esp32-para-principiantes" (se editan
 * en /admin); lo que falte dice "por definir". El registro está en /hardwarelabs/esp32/registro.
 */
export default async function Page() {
  const { taller, ev } = await getTallerHWL('esp32');
  const abiertas = ev?.estado === 'inscripciones';
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = `${rutaTaller(taller)}/registro`;
  const siguiente = tallerHWL('mi-primer-iot');

  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Placa medidor />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · Hardware Labs · talleres de hardware</p>
          <div className="hwl-marca">
            <img className="hwl-logo" src="/hwl/hwl-logo-matraz.webp" alt="Hardware Labs" width={664} height={216} />
            <p className="hwl-num">Taller<b>{taller.numero}</b></p>
          </div>
          <h1 className="hwl-titulo">{taller.nombre}</h1>
          <p className="hwl-lema">Tu primer microcontrolador, desde cero.</p>
          <p className="hwl-lead">Una placa del tamaño de un chicle que se conecta a WiFi, lee sensores y enciende lo que le pidas. En este taller la programas por primera vez, armas tus primeros circuitos y la conectas a internet. No necesitas saber de electrónica.</p>
          <div className="hwl-fila">
            <Link className="hwl-boton" href={registro}>{abiertas ? 'Apartar mi lugar' : 'Quiero entrar'}</Link>
            <a className="hwl-boton hwl-boton--2" href="#ruta">Qué vas a hacer</a>
          </div>
          <div className="hwl-chips">
            <span>Nivel · <b>desde cero</b></span>
            <span><b>Trae tu laptop</b></span>
            <span>Cupo <b>limitado</b></span>
          </div>
          <div className="hwl-fecha">
            <p>Fecha del taller</p>
            <p className="hwl-fecha-n">{fechas ?? 'Por anunciar'}</p>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="esp32">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; ¿qué es un ESP32?</p>
            <h2>Una computadora que cabe en tu mano.</h2>
            <p style={{ marginTop: 18 }}>Un <b>microcontrolador</b> es una computadora pequeñita que hace una sola cosa, siempre, en cuanto le das energía. El ESP32 es de los más populares porque es barato, potente y trae <b>WiFi y Bluetooth</b> integrados.</p>
            <p>Está en focos inteligentes, sensores de clima, robots y letreros de LEDs. Con unas cuantas líneas de código le dices qué hacer, y con unos cables lo conectas al mundo real.</p>
            <pre className="hwl-codigo" aria-label="Ejemplo de código: hacer parpadear un LED">
              <span className="k">void</span> <span className="f">loop</span>() {'{'}{'\n'}
              {'  '}<span className="f">digitalWrite</span>(<span className="n">2</span>, HIGH);  <span className="c">{'// enciende el LED'}</span>{'\n'}
              {'  '}<span className="f">delay</span>(<span className="n">500</span>);{'\n'}
              {'  '}<span className="f">digitalWrite</span>(<span className="n">2</span>, LOW);   <span className="c">{'// lo apaga'}</span>{'\n'}
              {'  '}<span className="f">delay</span>(<span className="n">500</span>);{'\n'}
              {'}'}
            </pre>
          </div>
          <div className="hwl-term">
            <div className="hwl-term-barra"><span>monitor serie · 115200</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={SERIAL} etiqueta="Ejemplo: subir un programa al ESP32 y ver su salida en el monitor serie" />
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ruta">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Del primer parpadeo al WiFi.</h2>
            <p className="hwl-sub">Tres pasos en una sesión, cada uno sobre el anterior. Sales con una placa que hace algo que tú programaste.</p>
          </div>
          <ol className="hwl-ruta">
            {PASOS.map((p) => (
              <li key={p.n} className="hwl-paso-ruta">
                <span className="hwl-n">{p.n}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
                <ul>{p.temas.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
            {siguiente && (
              <li className="hwl-paso-ruta final">
                <span className="hwl-n">→</span>
                <span className="hwl-kick">Taller {siguiente.numero}</span>
                <h3>{siguiente.pagina ? <Link href={rutaTaller(siguiente)}>{siguiente.nombre}</Link> : siguiente.nombre}</h3>
                <p>¿Te gustó? El siguiente taller de la serie lleva tu ESP32 a internet: sensores, datos en vivo y tu propio dashboard.</p>
                <ul><li>Mismo ESP32</li><li>Sensores en la nube</li><li>Tu propio dashboard</li></ul>
              </li>
            )}
          </ol>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="kit">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Lo que vas a usar.</h2>
            <p className="hwl-sub">Antes del taller te avisamos qué material se presta y qué tienes que llevar.</p>
          </div>
          <div className="hwl-kit">
            {KIT.map((k) => (
              <article key={k.nombre} className="hwl-pieza">
                <img src={`/hwl/kit/${k.icono}.webp`} alt="" width={48} height={48} />
                <h3>{k.nombre}</h3>
                <p>{k.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="serie">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Hardware Labs.</h2>
            <p className="hwl-sub">Una serie de talleres para pasar de no haber tocado un circuito a construir tus propios aparatos. Este es el primero.</p>
          </div>
          <Serie actual={taller.clave} />
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ficha">
        <div className="hwl-wrap hwl-cta">
          <div className="hwl-panel">
            <h2>Enciende tu primer LED.</h2>
            <p className="hwl-sub" style={{ fontSize: 19, marginTop: 18 }}>Si nunca has programado hardware, este taller es para ti. Si ya programas, en una tarde pasas del código en pantalla a cosas que se mueven, encienden y se conectan.</p>
            <p className="hwl-sub">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
            <Organizan firma />
          </div>
          <Ficha
            codigo={`HWL-${taller.numero}`}
            filas={[
              ['Taller', taller.nombre],
              ['Serie', `Hardware Labs · ${taller.numero}`],
              ['Fecha', fechas],
              ['Sede', ev?.sede ?? null],
              ['Nivel', 'Desde cero'],
              ['Cupo', ev?.cupo ? `${ev.cupo} lugares` : null],
              ['Material', null],
              ['Inscripción', 'Con tu cuenta de Undefined'],
            ]}
            lista={[
              'Laptop con Windows, macOS o Linux',
              'Ganas de equivocarte y volver a intentar',
              'Una cuenta de Undefined con tus datos completos',
            ]}
          >
            <Link className="hwl-boton" href={registro}>{abiertas ? 'Ir al registro' : 'Crear mi cuenta · El registro abre pronto'}</Link>
          </Ficha>
        </div>
      </section>
    </div>
  );
}
