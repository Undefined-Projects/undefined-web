import type { Metadata } from 'next';
import Link from 'next/link';
import '../hwl.css';
import { Ficha } from '@/components/hwl/Ficha';
import { Organizan } from '@/components/hwl/Organizan';
import { Impresora } from '@/components/hwl/Impresora';
import { Serie } from '@/components/hwl/Serie';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { getTallerHWL, rutaTaller, tallerHWL } from '@/lib/hwl';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'The Making Of A Printer · Hardware Labs',
  description:
    'The Making Of A Printer, de Hardware Labs: abre una impresora y entiende cómo llega la tinta al papel. Rodillos, motores y cabezal, el camino de la hoja y del archivo a la hoja impresa.',
};

const PASOS = [
  {
    n: '01', titulo: 'Rodillos, motores y cabezal',
    texto: 'Abres la impresora y separas sus piezas: motores que se mueven a pasos exactos, rodillos que jalan la hoja y el cabezal que dispara la tinta.',
    temas: ['Motores a pasos', 'Rodillos y engranes', 'El cabezal y los cartuchos'],
  },
  {
    n: '02', titulo: 'Cómo viaja la hoja por dentro',
    texto: 'Sigues el camino de una hoja desde la bandeja hasta la salida, y entiendes por qué a veces se atora.',
    temas: ['Bandeja y alimentación', 'Sensores de papel', 'Atascos y cómo evitarlos'],
  },
  {
    n: '03', titulo: 'Del archivo a la hoja impresa',
    texto: 'Ves cómo una imagen en tu computadora se convierte en miles de gotitas, línea por línea, en el lugar exacto.',
    temas: ['Imagen a puntos', 'Línea por línea', 'Colores con 4 tintas'],
  },
];

const KIT = [
  { icono: 'impresora', nombre: 'Una impresora', texto: 'Para abrirla y ver qué hay dentro.' },
  { icono: 'motor', nombre: 'Motores a pasos', texto: 'Mueven el cabezal y la hoja con precisión.' },
  { icono: 'cartucho', nombre: 'Cartuchos', texto: 'Cuatro tintas que, combinadas, hacen todos los colores.' },
  { icono: 'hojas', nombre: 'Hojas', texto: 'Para seguir su camino y para la prueba final.' },
  { icono: 'destornillador', nombre: 'Destornillador', texto: 'Para abrir la carcasa sin romper nada.' },
  { icono: 'laptop', nombre: 'Tu laptop', texto: 'Para mandar a imprimir lo que tú diseñes.' },
];

const IMPRESION: Linea[] = [
  { ms: 22, partes: [['p', '>'], ['', ' imprimir PRINT.PNG']] },
  { ms: 8, partes: [['d', 'calentando cabezal…   ok']] },
  { ms: 8, partes: [['d', 'jalando hoja…         ok']] },
  { ms: 6, partes: [['', 'línea    1/1200']] },
  { ms: 6, partes: [['', 'línea  600/1200']] },
  { ms: 6, partes: [['', 'línea 1200/1200']] },
  { ms: 4, partes: [] },
  { ms: 12, partes: [['g', 'hoja lista · una impresora imprimiendo una impresora']] },
];

/**
 * /hardwarelabs/the-making-of-a-printer — Hardware Labs · The Making Of A Printer (escena 02 de The Making Of).
 * El fondo (components/hwl/Impresora) es una impresora que imprime una hoja con el scroll; el medidor
 * muestra el avance. Fecha, sede, cupo y estado salen del evento "hwl-the-making-of-a-printer" (se editan
 * en /admin). El registro está en /hardwarelabs/the-making-of-a-printer/registro.
 */
export default async function Page() {
  const { taller, ev } = await getTallerHWL('the-making-of-a-printer');
  const abiertas = ev?.estado === 'inscripciones';
  const fechas = ev?.inicia_en ? [fechaCorta(ev.inicia_en), ev.termina_en ? fechaCorta(ev.termina_en) : null].filter(Boolean).join(' – ') : null;
  const registro = `${rutaTaller(taller)}/registro`;
  const anterior = tallerHWL('the-making-of-a-screen')!;

  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Impresora medidor />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · Hardware Labs · serie The Making Of</p>
          <div className="hwl-marca">
            <h1 className="hwl-claqueta">
              <img src="/hwl/makingof-printer.webp" alt="The Making Of A Printer" width={720} height={344} />
            </h1>
            <p className="hwl-num">Escena<b>02</b></p>
          </div>
          <p className="hwl-lema">Abre una impresora y entiende cómo llega la tinta al papel.</p>
          <p className="hwl-lead">Le das clic a imprimir y, segundos después, sale una hoja con tu archivo. En medio hay motores, rodillos, sensores y un cabezal que dispara miles de gotas por segundo en el lugar exacto. En este taller abres una impresora, separas sus piezas y entiendes cómo funciona cada una.</p>
          <div className="hwl-fila">
            <Link className="hwl-boton" href={registro}>{abiertas ? 'Apartar mi lugar' : 'Quiero entrar'}</Link>
            <a className="hwl-boton hwl-boton--2" href="#ruta">Qué vas a hacer</a>
          </div>
          <div className="hwl-chips">
            <span><b>Manos a la obra</b></span>
            <span>Vas a <b>desarmar</b></span>
            <span>Cupo <b>limitado</b></span>
          </div>
          <div className="hwl-fecha">
            <p>Fecha del taller</p>
            <p className="hwl-fecha-n">{fechas ?? 'Por anunciar'}</p>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="impresora">
        <div className="hwl-wrap hwl-caso">
          <div className="hwl-panel">
            <p className="hwl-kick">&gt; ¿cómo imprime una impresora?</p>
            <h2>Un robot que escribe con gotitas.</h2>
            <p style={{ marginTop: 18 }}>Una impresora de tinta es un <b>robot de dos ejes</b>: un motor jala la hoja hacia arriba, línea por línea, y otro lleva el cabezal de lado a lado. En cada pasada, el cabezal dispara <b>gotitas de tinta</b> justo donde va un punto de la imagen.</p>
            <p>Con solo cuatro tintas (cian, magenta, amarillo y negro) mezcladas en puntos diminutos, tu ojo ve todos los colores. Lo demás son rodillos, engranes y sensores que cuidan que la hoja vaya derecha.</p>
            <pre className="hwl-codigo" aria-label="Ejemplo de código: imprimir una imagen línea por línea">
              <span className="k">for</span> (fila = <span className="n">0</span>; fila &lt; alto; fila++) {'{'}{'\n'}
              {'  '}<span className="k">for</span> (x = <span className="n">0</span>; x &lt; ancho; x++){'\n'}
              {'    '}<span className="k">if</span> (<span className="f">pixel</span>(x, fila)) cabezal.<span className="f">disparar</span>(x);{'\n'}
              {'  '}rodillo.<span className="f">avanzar</span>(<span className="n">1</span>);  <span className="c">{'// la hoja sube una línea'}</span>{'\n'}
              {'}'}
            </pre>
          </div>
          <div className="hwl-term">
            <div className="hwl-term-barra"><span>cola de impresión</span><span>ejemplo ilustrativo</span></div>
            <Terminal lineas={IMPRESION} etiqueta="Ejemplo: mandar a imprimir una imagen y ver cómo avanza línea por línea" />
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="ruta">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>De la bandeja a la hoja impresa.</h2>
            <p className="hwl-sub">Tres pasos para entender una máquina que usas todos los días y nunca habías visto por dentro.</p>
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
              <span className="hwl-kick">Créditos finales</span>
              <h3>Fin de The Making Of</h3>
              <p>Esta es la última escena de la serie. ¿Te perdiste la primera? En <Link href={rutaTaller(anterior)}>{anterior.nombre}</Link> armas una pantalla de LEDs desde cero.</p>
              <ul><li>Escena 01 · A Screen</li><li>Escena 02 · A Printer</li></ul>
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
            <h2>Ábrela. Vas a entenderla.</h2>
            <p className="hwl-sub" style={{ fontSize: 19, marginTop: 18 }}>No necesitas saber de mecánica ni de electrónica: vas pieza por pieza. Sales entendiendo una máquina que usas todos los días y nunca habías visto por dentro.</p>
            <p className="hwl-sub">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
            <Organizan firma />
          </div>
          <Ficha
            codigo="HWL-MO-02"
            filas={[
              ['Taller', taller.nombre],
              ['Serie', 'Hardware Labs · The Making Of'],
              ['Escena', '02'],
              ['Fecha', fechas],
              ['Sede', ev?.sede ?? null],
              ['Nivel', null],
              ['Cupo', ev?.cupo ? `${ev.cupo} lugares` : null],
              ['Inscripción', 'Con tu cuenta de Undefined'],
            ]}
            lista={[
              'Laptop con Windows, macOS o Linux',
              'Curiosidad por ver qué hay dentro',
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
