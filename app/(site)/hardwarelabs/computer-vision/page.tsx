import type { Metadata } from 'next';
import Link from 'next/link';
import '../hwl.css';
import { Ficha } from '@/components/hwl/Ficha';
import { Linea } from '@/components/hwl/Linea';
import { Organizan } from '@/components/hwl/Organizan';
import { Serie } from '@/components/hwl/Serie';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { Terminal, type Linea as LineaTerminal } from '@/components/apiwars/Terminal';
import { getTallerHWL, rutaTaller, tallerHWL } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Computer Vision · Hardware Labs',
  description:
    'Taller 03 de Hardware Labs: enseña a una cámara a detectar botellas defectuosas. Cámaras virtuales en Undefined Labs, visión clásica y redes neuronales, y un marcador para competir.',
};

const PASOS = [
  {
    n: '01', titulo: 'Cámaras virtuales',
    texto: 'Te conectas a Undefined Labs: una línea de producción simulada donde pasan botellas frente a dos cámaras. Cada botella te llega como imagen.',
    temas: ['Imágenes como números', 'Cámara lateral y superior', 'El SDK de Python'],
  },
  {
    n: '02', titulo: 'Visión clásica y redes',
    texto: 'Primero con reglas: colores, contornos y niveles. Después entrenas una red neuronal con miles de ejemplos etiquetados y comparas.',
    temas: ['Umbrales y máscaras', 'Datasets etiquetados', 'Redes neuronales (CNN)'],
  },
  {
    n: '03', titulo: 'Compite por el mejor puntaje',
    texto: 'Conectas tu modelo a la línea en vivo: decide en segundos si cada botella pasa o se expulsa, y el marcador hace el resto.',
    temas: ['Decidir contra reloj', 'Precisión vs. recall', 'Marcador en vivo'],
  },
];

const DEFECTOS = ['Sin tapa', 'Tapa mal colocada', 'Bajo nivel', 'Sobrellenado', 'Sin etiqueta', 'Etiqueta chueca', 'Grieta', 'Contaminación', 'Abolladura'];

const PUNTOS: [string, string, string][] = [
  ['Defecto atrapado', '+3', 'ok'],
  ['Buena que pasa', '+1', 'ok'],
  ['Falso rechazo', '−2', 'mal'],
  ['Defecto que escapa', '−6', 'mal'],
];

const KIT = [
  { icono: 'laptop', nombre: 'Tu laptop', texto: 'Con Python 3. Ahí corre tu modelo.' },
  { icono: 'camara', nombre: 'Cámaras virtuales', texto: 'Lateral (480×360) y superior (360×360) de Undefined Labs.' },
  { icono: 'botella', nombre: 'La línea de botellas', texto: 'Botellas buenas y con 9 tipos de defecto, en tres dificultades.' },
  { icono: 'red', nombre: 'Tu modelo', texto: 'Reglas, una red neuronal o lo que se te ocurra. Tú decides.' },
];

const SESION: LineaTerminal[] = [
  { ms: 22, partes: [['p', '$'], ['', ' python mi_modelo.py']] },
  { ms: 8, partes: [['d', 'Conectado a Undefined Labs · Línea 01']] },
  { ms: 8, partes: [['', 'botella  12  pasa      ok']] },
  { ms: 8, partes: [['p', 'botella  13  RECHAZA   bajo nivel']] },
  { ms: 8, partes: [['', 'botella  14  pasa      ok']] },
  { ms: 8, partes: [['p', 'botella  15  RECHAZA   grieta']] },
  { ms: 4, partes: [] },
  { ms: 12, partes: [['g', 'puntos 41 · detección 92 % · escapes 1']] },
];

/**
 * /hardwarelabs/computer-vision — Hardware Labs · Taller 03: Computer Vision.
 * Se trabaja sobre Undefined Labs, el simulador de línea de inspección del grupo. El fondo
 * (components/hwl/Linea) es esa misma línea: el modelo se "entrena" con el scroll y el medidor muestra
 * su precisión. Fecha, sede, cupo y estado salen del evento "hwl-computer-vision" (se editan en /admin).
 * El registro está en /hardwarelabs/computer-vision/registro.
 */
export default async function Page() {
  const { taller, ev } = await getTallerHWL('computer-vision');
  const abiertas = ev?.estado === 'inscripciones';
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = `${rutaTaller(taller)}/registro`;
  const anterior = tallerHWL('mi-primer-iot')!;
  const siguiente = tallerHWL('the-making-of-a-screen')!;

  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Linea medidor />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · Hardware Labs · talleres de hardware</p>
          <div className="hwl-marca">
            <img className="hwl-logo" src="/hwl/hwl-logo-matraz.webp" alt="Hardware Labs" width={664} height={216} />
            <p className="hwl-num">Taller<b>{taller.numero}</b></p>
          </div>
          <h1 className="hwl-titulo">{taller.nombre}</h1>
          <p className="hwl-lema">Enseña a una cámara a detectar botellas defectuosas.</p>
          <p className="hwl-lead">En una fábrica, nadie revisa botella por botella: lo hace una cámara. En este taller entras a <b>Undefined Labs</b>, una línea de producción virtual, y programas el modelo que decide qué botellas pasan y cuáles se tiran. Después lo pones a competir.</p>
          <div className="hwl-fila">
            <Link className="hwl-boton" href={registro}>{abiertas ? 'Apartar mi lugar' : 'Quiero entrar'}</Link>
            <a className="hwl-boton hwl-boton--2" href="#labs">Conoce Undefined Labs</a>
          </div>
          <div className="hwl-chips">
            <span><b>Trae tu laptop</b></span>
            <span>Con <b>Python</b></span>
            <span>Con <b>marcador</b> en vivo</span>
          </div>
          <div className="hwl-fecha">
            <p>Fecha del taller</p>
            <p className="hwl-fecha-n">{fechas ?? 'Por anunciar'}</p>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="vision">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; ¿qué es la visión computacional?</p>
            <h2>Para una computadora, una foto es una tabla de números.</h2>
            <p style={{ marginTop: 18 }}>La <b>visión computacional</b> enseña a una computadora a entender imágenes: encontrar un objeto, leer una placa, notar que algo está mal. Cada imagen es una cuadrícula de pixeles, y cada pixel, tres números de color.</p>
            <p>Con reglas sencillas ("si arriba no hay rosa, falta la tapa") ya puedes atrapar varios defectos. Para los difíciles, como una grieta o una partícula, entrenas una <b>red neuronal</b> que aprende de miles de ejemplos.</p>
            <pre className="hwl-codigo" aria-label="Ejemplo de código: conectar un modelo a Undefined Labs">
              <span className="k">from</span> undefined_labs <span className="k">import</span> Lab{'\n\n'}
              lab = <span className="f">Lab</span>(<span className="n">&quot;http://labs…&quot;</span>, name=<span className="n">&quot;mi-equipo&quot;</span>){'\n'}
              <span className="k">for</span> insp <span className="k">in</span> lab.<span className="f">inspections</span>():{'\n'}
              {'    '}foto = insp.<span className="f">image</span>(<span className="n">&quot;side&quot;</span>)  <span className="c"># numpy 360×480</span>{'\n'}
              {'    '}<span className="k">if</span> <span className="f">mi_modelo</span>(foto):{'\n'}
              {'        '}insp.<span className="f">reject</span>()   <span className="c"># fuera de la línea</span>{'\n'}
              {'    '}<span className="k">else</span>:{'\n'}
              {'        '}insp.<span className="f">accept</span>()
            </pre>
          </div>
          <div className="hwl-term">
            <div className="hwl-term-barra"><span>tu modelo · línea en vivo</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={SESION} etiqueta="Ejemplo: un modelo decide en vivo qué botellas pasan y cuáles se rechazan, y al final muestra su puntaje" />
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="labs">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; Undefined Labs</p>
            <h2>Una fábrica que cabe en tu laptop.</h2>
            <p style={{ marginTop: 18 }}>Undefined Labs es un laboratorio virtual hecho por Undefined: una cinta transportadora con botellas, dos cámaras y un expulsor. Tu modelo recibe las fotos de cada botella y tiene unos segundos para decidir antes de que llegue al expulsor.</p>
            <p>Hay botellas buenas y con <b>9 tipos de defecto</b>, en tres dificultades, con ruido, reflejos y desenfoque. Y trae datos etiquetados para que entrenes tu propio modelo.</p>
            <ul className="hwl-defectos">{DEFECTOS.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; el marcador</p>
            <h3 style={{ fontSize: 22, marginBottom: 14 }}>Cada decisión cuenta.</h3>
            <table className="hwl-puntos">
              <tbody>{PUNTOS.map(([k, v, c]) => <tr key={k} className={c}><th>{k}</th><td>{v}</td></tr>)}</tbody>
            </table>
            <p className="hwl-sub" style={{ marginTop: 16 }}>Dejar escapar un defecto cuesta más que tirar una botella buena: como en una fábrica real. Gana quien mejor equilibre las dos cosas.</p>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ruta">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>De pixeles a decisiones.</h2>
            <p className="hwl-sub">Tres pasos en una sesión. No hace falta haber tomado los talleres {tallerHWL('esp32')!.numero} y {anterior.numero}: este se trabaja completo en tu laptop.</p>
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
              <span className="hwl-kick">{siguiente.serie}</span>
              <h3>{siguiente.pagina ? <Link href={rutaTaller(siguiente)}>{siguiente.nombre}</Link> : siguiente.nombre}</h3>
              <p>La serie sigue con The Making Of: armar aparatos completos, pieza por pieza, empezando por una pantalla de LEDs.</p>
              <ul><li>Matrices de LEDs</li><li>Soldar y cablear</li><li>Texto y animaciones</li></ul>
            </li>
          </ol>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="kit">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Lo que vas a usar.</h2>
            <p className="hwl-sub">Aquí no hay cables: todo corre en tu laptop. Antes del taller te mandamos cómo dejarla lista.</p>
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
            <p className="hwl-sub">Una serie de talleres para pasar de no haber tocado un circuito a construir tus propios aparatos. Este es el tercero.</p>
          </div>
          <Serie actual={taller.clave} />
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ficha">
        <div className="hwl-wrap hwl-cta">
          <div className="hwl-panel">
            <h2>¿Tu modelo aguanta la línea?</h2>
            <p className="hwl-sub" style={{ fontSize: 19, marginTop: 18 }}>Si nunca has hecho visión computacional, empiezas con reglas que entiendes en cinco minutos. Si ya sabes, la dificultad difícil y el marcador te van a dar pelea.</p>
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
              ['Herramienta', 'Undefined Labs'],
              ['Lenguaje', 'Python'],
              ['Cupo', ev?.cupo ? `${ev.cupo} lugares` : null],
              ['Inscripción', 'Con tu cuenta de Undefined'],
            ]}
            lista={[
              'Laptop con Python 3',
              'Saber algo de Python ayuda',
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
