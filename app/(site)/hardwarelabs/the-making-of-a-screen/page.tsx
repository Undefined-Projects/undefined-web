import type { Metadata } from 'next';
import Link from 'next/link';
import '../hwl.css';
import { Ficha } from '@/components/hwl/Ficha';
import { Organizan } from '@/components/hwl/Organizan';
import { Pantalla } from '@/components/hwl/Pantalla';
import { Serie } from '@/components/hwl/Serie';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { getTallerHWL, rutaTaller, tallerHWL } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'The Making Of A Screen · Hardware Labs',
  description:
    'The Making Of A Screen, de Hardware Labs: construye una pantalla de LEDs y haz que diga lo que quieras. Cómo funciona una matriz LED, cablear y soldar el panel, y programar texto y animaciones.',
};

const PASOS = [
  {
    n: '01', titulo: 'Cómo funciona una matriz LED',
    texto: 'Una pantalla es una cuadrícula de luces. Entiendes cómo se enciende cada pixel sin cablear cientos de LEDs uno por uno.',
    temas: ['Pixeles = LEDs', 'Filas y columnas', 'Refresco y brillo'],
  },
  {
    n: '02', titulo: 'Cablear y soldar el panel',
    texto: 'Tomas el cautín: sueldas conexiones, armas el panel y lo conectas a la placa y a su fuente de poder.',
    temas: ['Soldar paso a paso', 'Fuente de poder', 'Probar sin quemar nada'],
  },
  {
    n: '03', titulo: 'Programar texto y animación',
    texto: 'Le dices qué mostrar: tu nombre desplazándose, un dibujo en pixel art o una animación que tú diseñas.',
    temas: ['Texto que se desplaza', 'Dibujos en pixel art', 'Animaciones'],
  },
];

const KIT = [
  { icono: 'matriz', nombre: 'Matriz de LEDs', texto: 'Cientos de LEDs en una cuadrícula: tu pantalla.' },
  { icono: 'placa', nombre: 'Placa ESP32', texto: 'Le dice a cada LED cuándo y de qué color encenderse.' },
  { icono: 'cautin', nombre: 'Cautín', texto: 'Para soldar las conexiones del panel.' },
  { icono: 'estano', nombre: 'Estaño', texto: 'El metal que une los cables con el panel.' },
  { icono: 'fuente', nombre: 'Fuente de poder', texto: 'Muchos LEDs piden más energía que un USB.' },
  { icono: 'cables', nombre: 'Cables', texto: 'Datos y energía, del panel a la placa.' },
  { icono: 'laptop', nombre: 'Tu laptop', texto: 'Para programar lo que va a mostrar la pantalla.' },
];

const PRUEBA: Linea[] = [
  { ms: 22, partes: [['p', '>'], ['', ' prueba de pixeles']] },
  { ms: 6, partes: [['d', 'fila  1/16  ok']] },
  { ms: 6, partes: [['d', 'fila  8/16  ok']] },
  { ms: 6, partes: [['d', 'fila 16/16  ok']] },
  { ms: 10, partes: [['g', '512 LEDs · 0 fallas']] },
  { ms: 4, partes: [] },
  { ms: 22, partes: [['p', '>'], ['', ' panel.texto("UNDEFINED")']] },
  { ms: 12, partes: [['p', 'mostrando: UNDEFINED ←']] },
];

/**
 * /hardwarelabs/the-making-of-a-screen — Hardware Labs · The Making Of A Screen (escena 01 de The Making Of).
 * El fondo (components/hwl/Pantalla) es un muro de LEDs que se arma con el scroll y al final enciende;
 * el medidor muestra el ensamble. Fecha, sede, cupo y estado salen del evento "hwl-the-making-of-a-screen"
 * (se editan en /admin). El registro está en /hardwarelabs/the-making-of-a-screen/registro.
 */
export default async function Page() {
  const { taller, ev } = await getTallerHWL('the-making-of-a-screen');
  const abiertas = ev?.estado === 'inscripciones';
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = `${rutaTaller(taller)}/registro`;
  const siguiente = tallerHWL('the-making-of-a-printer')!;

  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Pantalla medidor />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · Hardware Labs · serie The Making Of</p>
          <div className="hwl-marca">
            <h1 className="hwl-claqueta">
              <img src="/hwl/makingof-screen.webp" alt="The Making Of A Screen" width={720} height={344} />
            </h1>
            <p className="hwl-num">Escena<b>01</b></p>
          </div>
          <p className="hwl-lema">Construye una pantalla de LEDs y haz que diga lo que quieras.</p>
          <p className="hwl-lead">Los letreros de las tiendas, los marcadores de los estadios y las pantallas gigantes de los conciertos funcionan igual: miles de LEDs en una cuadrícula. En este taller armas la tuya, la sueldas, la conectas y la programas para que muestre tu nombre, un dibujo o una animación.</p>
          <div className="hwl-fila">
            <Link className="hwl-boton" href={registro}>{abiertas ? 'Apartar mi lugar' : 'Quiero entrar'}</Link>
            <a className="hwl-boton hwl-boton--2" href="#ruta">Qué vas a hacer</a>
          </div>
          <div className="hwl-chips">
            <span><b>Manos a la obra</b></span>
            <span>Vas a <b>soldar</b></span>
            <span>Cupo <b>limitado</b></span>
          </div>
          <div className="hwl-fecha">
            <p>Fecha del taller</p>
            <p className="hwl-fecha-n">{fechas ?? 'Por anunciar'}</p>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="pantalla">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; ¿cómo funciona una pantalla de LEDs?</p>
            <h2>Cada pixel es una luz.</h2>
            <p style={{ marginTop: 18 }}>Una pantalla de LEDs es una <b>cuadrícula de luces</b>: un panel de 32 × 16 ya son 512 LEDs. Nadie los conecta uno por uno; se organizan en filas y columnas, o en cadena, y una placa decide cuáles encender, <b>cientos de veces por segundo</b>.</p>
            <p>Si las enciende lo bastante rápido, tu ojo ve una imagen fija. Si cambia lo que enciende poco a poco, ve movimiento: así nacen el texto que se desplaza y las animaciones.</p>
            <pre className="hwl-codigo" aria-label="Ejemplo de código: mostrar un texto que se desplaza en el panel">
              panel.<span className="f">brillo</span>(<span className="n">40</span>);{'\n'}
              panel.<span className="f">texto</span>(<span className="n">&quot;UNDEFINED&quot;</span>, ROSA);{'\n'}
              <span className="k">while</span> (<span className="k">true</span>) {'{'}{'\n'}
              {'  '}panel.<span className="f">desplazar</span>(<span className="n">1</span>);  <span className="c">{'// mueve el texto'}</span>{'\n'}
              {'  '}panel.<span className="f">mostrar</span>();{'\n'}
              {'  '}<span className="f">delay</span>(<span className="n">60</span>);{'\n'}
              {'}'}
            </pre>
          </div>
          <div className="hwl-term">
            <div className="hwl-term-barra"><span>panel · 32×16</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={PRUEBA} etiqueta="Ejemplo: probar cada fila del panel y después mostrar un texto" />
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ruta">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>De un montón de LEDs a una pantalla.</h2>
            <p className="hwl-sub">Tres pasos, de entender cómo funciona a verla encendida con lo que tú programaste.</p>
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
            <li className="hwl-paso-ruta final">
              <span className="hwl-n">→</span>
              <span className="hwl-kick">The Making Of · Escena 02</span>
              <h3>{siguiente.pagina ? <Link href={rutaTaller(siguiente)}>{siguiente.nombre}</Link> : siguiente.nombre}</h3>
              <p>La siguiente escena abre una impresora para entender cómo llega la tinta al papel.</p>
              <ul><li>Rodillos y motores</li><li>El cabezal</li><li>Del archivo a la hoja</li></ul>
            </li>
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
            <p className="hwl-sub">Una serie de talleres para pasar de no haber tocado un circuito a construir tus propios aparatos. The Making Of es su parte más manual: aparatos completos, pieza por pieza.</p>
          </div>
          <Serie actual={taller.clave} />
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ficha">
        <div className="hwl-wrap hwl-cta">
          <div className="hwl-panel">
            <h2>Enciende tu propia pantalla.</h2>
            <p className="hwl-sub" style={{ fontSize: 19, marginTop: 18 }}>Si nunca has soldado, aquí aprendes. Sales sabiendo cómo funcionan todas esas pantallas de LEDs que ves en la calle, porque armaste una.</p>
            <p className="hwl-sub">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
            <Organizan firma />
          </div>
          <Ficha
            codigo="HWL-MO-01"
            filas={[
              ['Taller', taller.nombre],
              ['Serie', 'Hardware Labs · The Making Of'],
              ['Escena', '01'],
              ['Fecha', fechas],
              ['Sede', ev?.sede ?? null],
              ['Nivel', null],
              ['Cupo', ev?.cupo ? `${ev.cupo} lugares` : null],
              ['Inscripción', 'Con tu cuenta de Undefined'],
            ]}
            lista={[
              'Laptop con Windows, macOS o Linux',
              'Ropa cómoda: vamos a soldar',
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
