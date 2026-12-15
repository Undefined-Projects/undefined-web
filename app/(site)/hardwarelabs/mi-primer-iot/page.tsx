import type { Metadata } from 'next';
import Link from 'next/link';
import '../hwl.css';
import { Ficha } from '@/components/hwl/Ficha';
import { Organizan } from '@/components/hwl/Organizan';
import { Red } from '@/components/hwl/Red';
import { Serie } from '@/components/hwl/Serie';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { getTallerHWL, rutaTaller, tallerHWL } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Mi Primer IoT · Hardware Labs',
  description:
    'Taller 02 de Hardware Labs: conecta sensores a internet y mira tus datos en vivo. Lee sensores con un ESP32, envía los datos por WiFi y arma tu propio dashboard.',
};

const PASOS = [
  {
    n: '01', titulo: 'Lee sensores con un ESP32',
    texto: 'Conectas un sensor de humedad y uno de temperatura al ESP32 y conviertes sus lecturas en números que tu código entiende.',
    temas: ['Sensores analógicos y digitales', 'Calibrar una lectura', 'El monitor serie'],
  },
  {
    n: '02', titulo: 'Envía datos por WiFi',
    texto: 'Tu placa se conecta a la red y manda cada lectura a internet, cada tantos segundos, sin que tengas que tocarla.',
    temas: ['Conexión WiFi', 'Enviar datos a un servidor', 'Mensajes con MQTT'],
  },
  {
    n: '03', titulo: 'Arma tu propio dashboard',
    texto: 'Ves tus datos en vivo en una gráfica y programas una alerta: si la planta tiene sed, te avisa.',
    temas: ['Gráficas en vivo', 'Alertas', 'Verlo desde tu celular'],
  },
];

const KIT = [
  { icono: 'placa', nombre: 'Placa ESP32', texto: 'La misma del Taller 01: el cerebro que lee y envía.' },
  { icono: 'humedad', nombre: 'Sensor de humedad', texto: 'Se clava en la tierra y mide qué tan húmeda está.' },
  { icono: 'temperatura', nombre: 'Sensor de temperatura', texto: 'Temperatura y humedad del aire, en un solo componente.' },
  { icono: 'wifi', nombre: 'Red WiFi', texto: 'La placa necesita internet para mandar sus datos.' },
  { icono: 'usb', nombre: 'Cable USB', texto: 'Alimenta la placa y sube tus programas.' },
  { icono: 'laptop', nombre: 'Tu laptop', texto: 'Donde escribes el código y ves tu dashboard.' },
];

const DASHBOARD: Linea[] = [
  { ms: 22, partes: [['p', '>'], ['', ' esperando datos de nodo-01…']] },
  { ms: 10, partes: [['g', 'nodo-01 conectado · IP 192.168.0.42']] },
  { ms: 8, partes: [['', 'planta/humedad      62 %']] },
  { ms: 8, partes: [['', 'planta/temperatura  24.1 °C']] },
  { ms: 8, partes: [['', 'planta/humedad      48 %']] },
  { ms: 8, partes: [['', 'planta/humedad      31 %']] },
  { ms: 4, partes: [] },
  { ms: 12, partes: [['p', 'ALERTA: la planta tiene sed · regar']] },
];

/**
 * /hardwarelabs/mi-primer-iot — Hardware Labs · Taller 02: Mi Primer IoT.
 * El fondo (components/hwl/Red) es una ciudad cuyos sensores se conectan con el scroll y mandan datos a
 * una nube; el medidor muestra los nodos en línea. Fecha, sede, cupo y estado salen del evento
 * "hwl-mi-primer-iot" (se editan en /admin). El registro está en /hardwarelabs/mi-primer-iot/registro.
 */
export default async function Page() {
  const { taller, ev } = await getTallerHWL('mi-primer-iot');
  const abiertas = ev?.estado === 'inscripciones';
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = `${rutaTaller(taller)}/registro`;
  const anterior = tallerHWL('esp32')!;
  const siguiente = tallerHWL('computer-vision')!;

  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Red medidor />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · Hardware Labs · talleres de hardware</p>
          <div className="hwl-marca">
            <img className="hwl-logo" src="/hwl/hwl-logo-matraz.webp" alt="Hardware Labs" width={664} height={216} />
            <p className="hwl-num">Taller<b>{taller.numero}</b></p>
          </div>
          <h1 className="hwl-titulo">{taller.nombre}</h1>
          <p className="hwl-lema">Conecta sensores a internet y mira tus datos en vivo.</p>
          <p className="hwl-lead">Una planta que te avisa cuando tiene sed. Un cuarto que te dice su temperatura desde cualquier lugar. En este taller conectas sensores a un ESP32, mandas sus lecturas por WiFi y las ves en vivo en tu propio dashboard.</p>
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

      <section className="hwl-sec hwl-banda" id="iot">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; ¿qué es el internet de las cosas?</p>
            <h2>Objetos que hablan por internet.</h2>
            <p style={{ marginTop: 18 }}>El <b>internet de las cosas</b> (IoT) son objetos comunes con un pequeño cerebro y conexión: miden algo del mundo real y lo mandan a internet para que tú, o otro programa, decidan qué hacer.</p>
            <p>Son los termostatos inteligentes, los medidores de calidad del aire y los invernaderos que se riegan solos. Todos siguen la misma receta que vas a armar aquí: <b>un sensor, una placa con WiFi y un lugar donde ver los datos</b>.</p>
            <pre className="hwl-codigo" aria-label="Ejemplo de código: leer un sensor y enviar el dato">
              <span className="k">void</span> <span className="f">loop</span>() {'{'}{'\n'}
              {'  '}<span className="k">int</span> humedad = <span className="f">leerHumedad</span>();{'\n'}
              {'  '}<span className="f">publicar</span>(<span className="n">&quot;planta/humedad&quot;</span>, humedad);{'\n'}
              {'  '}<span className="f">delay</span>(<span className="n">5000</span>);  <span className="c">{'// cada 5 segundos'}</span>{'\n'}
              {'}'}
            </pre>
          </div>
          <div className="hwl-term">
            <div className="hwl-term-barra"><span>dashboard · planta</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={DASHBOARD} etiqueta="Ejemplo: el dashboard recibe las lecturas del sensor y lanza una alerta cuando la planta necesita agua" />
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ruta">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Del sensor a tu celular.</h2>
            <p className="hwl-sub">Tres pasos en una sesión. Si tomaste el Taller {anterior.numero}, llegas con ventaja; si no, empezamos desde cero.</p>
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
              <span className="hwl-kick">Taller {siguiente.numero}</span>
              <h3>{siguiente.pagina ? <Link href={rutaTaller(siguiente)}>{siguiente.nombre}</Link> : siguiente.nombre}</h3>
              <p>El siguiente taller de la serie le pone ojos a tus proyectos: una cámara que detecta objetos con inteligencia artificial.</p>
              <ul><li>Cámaras virtuales</li><li>Visión clásica y redes</li><li>Compite por el puntaje</li></ul>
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
            <p className="hwl-sub">Una serie de talleres para pasar de no haber tocado un circuito a construir tus propios aparatos. Este es el segundo.</p>
          </div>
          <Serie actual={taller.clave} />
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ficha">
        <div className="hwl-wrap hwl-cta">
          <div className="hwl-panel">
            <h2>Haz que tu planta te hable.</h2>
            <p className="hwl-sub" style={{ fontSize: 19, marginTop: 18 }}>No necesitas experiencia: en una sesión pasas de un sensor suelto a datos en vivo en tu celular. Si ya tomaste <Link href={rutaTaller(anterior)}>{anterior.nombre}</Link>, aquí le das internet a lo que construiste.</p>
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
              'Celular para ver tu dashboard (opcional)',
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
