import type { Metadata } from 'next';
import Link from 'next/link';
import './lovecraft.css';
import { Abismo } from '@/components/lovecraft/Abismo';
import { Cifrado } from '@/components/lovecraft/Cifrado';
import { CuentaRegresiva } from '@/components/lovecraft/CuentaRegresiva';
import { fuentesALM } from '@/components/lovecraft/fuentes';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { getALM } from '@/lib/lovecraft';
import { MODALIDADES } from '@/lib/eventos';
import { Ficha } from '@/components/lovecraft/Ficha';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'A Lovecraftian Mystery',
  description:
    'Búsqueda de ciberseguridad de Undefined con temática de H. P. Lovecraft: todo noviembre de 2027 te infiltras en sistemas y resuelves acertijos. La fase virtual es abierta a todos y los 8 mejores pasan a la final presencial. Habrá material y talleres para empezar desde cero.',
};

/** La primera pista se revela el lunes 1 de noviembre de 2027 a medianoche, hora de Chihuahua. */
const PRIMERA_PISTA = '2027-11-01T00:00:00-06:00';

const ARCHIVOS = [
  { n: 'A-01', titulo: 'El libro que no existe', texto: 'Lovecraft inventó el Necronomicon y lo citó tanto, con autor y fechas, que lectores y bibliotecas empezaron a buscarlo.', sello: 'Ficción' },
  { n: 'A-02', titulo: 'El hombre de las cartas', texto: 'Se calcula que escribió decenas de miles de cartas. Muchas revelan más de él que cualquiera de sus cuentos.', sello: 'Persona' },
  { n: 'A-03', titulo: 'Los sueños', texto: 'Desde niño contaba pesadillas con criaturas aladas sin rostro. Varias de sus historias nacieron de lo que soñaba.', sello: 'Persona' },
  { n: 'A-04', titulo: 'El círculo', texto: 'Prestaba ideas y monstruos a sus amigos escritores, que los usaban en sus propios relatos. Así nació un mundo compartido.', sello: 'Autor' },
];

const LINEA: [string, string, boolean?][] = [
  ['1890', 'Nace el 20 de agosto en Providence, Rhode Island.'],
  ['1893', 'Su padre es internado en un hospital psiquiátrico; muere en 1898.'],
  ['1904', 'Muere su abuelo y la familia pierde la casa de su infancia.'],
  ['1908', 'Deja la preparatoria sin graduarse y pasa años casi recluido.'],
  ['1914', 'Entra al periodismo amateur: empieza la era de las cartas.'],
  ['1923', 'Weird Tales publica “Dagon”.', true],
  ['1924', 'Se casa con Sonia Greene y se muda a Nueva York.'],
  ['1926', 'Vuelve a Providence y escribe “The Call of Cthulhu”.', true],
  ['1937', 'Muere el 15 de marzo, a los 46 años, casi desconocido.', true],
  ['1977', 'Sus lectores le ponen lápida con la frase “I am Providence”.'],
];

const CATEGORIAS = [
  { area: 'Criptografía', nombre: 'El Necronomicon cifrado', texto: 'Textos ocultos tras cifrados clásicos y modernos. Encuentra la llave o rompe el candado.' },
  { area: 'Web', nombre: 'Las puertas de Arkham', texto: 'Páginas con accesos que no deberían estar abiertos. Revisa lo que el navegador no te enseña.' },
  { area: 'Esteganografía', nombre: 'Lo que hay en la imagen', texto: 'Mensajes escondidos dentro de imágenes, audio y archivos que parecen inofensivos.' },
  { area: 'OSINT', nombre: 'Rastros en Providence', texto: 'Información pública sobre el autor y su mundo que tendrás que encontrar y conectar.' },
  { area: 'Forense', nombre: 'Cartas perdidas', texto: 'Archivos dañados y metadatos que cuentan más de lo que parece a simple vista.' },
  { area: 'Reversing', nombre: 'La lengua de los primigenios', texto: 'Programas que guardan la clave en algún lugar de su código.' },
];

const SESION: Linea[] = [
  { ms: 22, partes: [['p', '$'], ['', ' ls -la carta_1926/']] },
  { ms: 6, partes: [['d', '-rw-r--r--  carta.txt']] },
  { ms: 6, partes: [['d', '-rw-r--r--  .no_abrir']] },
  { ms: 22, partes: [['p', '$'], ['', ' cat carta_1926/.no_abrir']] },
  { ms: 8, partes: [['', 'VW5kZWZpbmVkOiBlbCBvam8geWEgdGUgdmlv']] },
  { ms: 22, partes: [['p', '$'], ['', ' cat carta_1926/.no_abrir | base64 -d']] },
  { ms: 10, partes: [['g', 'Undefined: el ojo ya te vio']] },
  { ms: 4, partes: [] },
  { ms: 10, partes: [['d', '# pista desbloqueada: sigue al siguiente sistema']] },
];

/**
 * /lovecraftianmystery — A Lovecraftian Mystery: búsqueda de ciberseguridad en dos fases durante noviembre de 2027.
 * Fase I virtual y abierta a todos (la primera pista sale el 1 de noviembre); los 8 mejores van a la final presencial.
 * El fondo (components/lovecraft/Abismo) cambia con el scroll y un medidor muestra la cordura.
 * Sede, modalidad y estado salen del evento "a-lovecraftian-mystery" (se editan en /admin); lo que falte dice "por definir".
 * El registro está en /lovecraftianmystery/registro.
 */
export default async function Page() {
  const ev = await getALM();
  const abiertas = ev?.estado === 'inscripciones';
  const sede = ev?.sede ?? null;
  const modalidad = abiertas && ev ? MODALIDADES[ev.modalidad] : null;
  const registro = '/lovecraftianmystery/registro';

  return (
    <div className={`alm ${fuentesALM}`}>
      <Abismo cordura />

      <section className="alm-sec alm-portada" id="inicio">
        <div className="alm-wrap">
          <div className="alm-org"><img src="/apiwars/undefined-events.webp" alt="undefined_events" width={228} height={40} /></div>
          <p className="alm-kick">Presenta · ciberseguridad y acertijos en dos fases</p>
          <h1>A Lovecraftian Mystery<i>Lo que no está muerto puede yacer eternamente</i></h1>
          <p className="alm-lead">Sistemas que no deberían existir guardan los secretos de un autor que murió casi desconocido. Infíltrate, rompe cifrados, recupera archivos y sigue el rastro de H. P. Lovecraft de un servidor a otro hasta llegar a la respuesta.</p>
          <div className="alm-fila">
            <Link className="alm-boton" href={registro}>{abiertas ? 'Inscribirme' : 'Unirme a la búsqueda'}</Link>
            <a className="alm-boton alm-boton--2" href="#fases">Cómo funciona</a>
          </div>
          <div className="alm-chips">
            <span>Fase I · virtual · <b>abierta a todos</b></span>
            <span>Fase II · presencial · <b>solo 8</b></span>
            <span>Todo noviembre 2027</span>
          </div>
          <div className="alm-cd">
            <p>La primera pista se revela el lunes 1 de noviembre de 2027</p>
            <CuentaRegresiva meta={PRIMERA_PISTA} aviso="La primera pista ya fue revelada" />
          </div>
        </div>
      </section>

      <section className="alm-sec alm-banda" id="caso">
        <div className="alm-wrap alm-caso">
          <div className="alm-panel">
            <p className="alm-kick">&gt; el caso</p>
            <h2>Providence guarda algo, y alguien dejó pistas.</h2>
            <p style={{ marginTop: 18 }}>Howard Phillips Lovecraft inventó dioses que duermen bajo el mar, una universidad en un pueblo que no existe y un libro maldito que todavía hay quien busca en bibliotecas. Pero el mayor misterio quizá sea él: un hombre que casi no salía de su ciudad y que, al mismo tiempo, se escribía con medio continente.</p>
            <p>En esta búsqueda vas a infiltrarte en sistemas construidos para el evento: servidores, páginas y archivos que esconden las dos caras de Lovecraft, el autor y la persona. Cada acceso que consigas o acertijo que resuelvas te da la llave del siguiente, y no todas las puertas están donde esperas.</p>
          </div>
          <div className="alm-panel">
            <blockquote>“That is not dead which can eternal lie, and with strange aeons even death may die.”<small>H. P. Lovecraft · “The Call of Cthulhu”, 1928</small></blockquote>
            <Cifrado claro="La primera pista despierta el uno de noviembre." />
          </div>
        </div>
      </section>

      <section className="alm-sec alm-banda" id="fases">
        <div className="alm-wrap">
          <h2 style={{ maxWidth: '20ch' }}>Todos empiezan. Ocho llegan. Uno resuelve el expediente.</h2>
          <p className="alm-sub" style={{ marginTop: 12 }}>La búsqueda tiene dos fases. La primera es en línea y cualquiera puede entrar; la segunda es en persona y solo para quienes mejor se infiltraron en la primera.</p>
          <div className="alm-embudo">
            <div className="alm-fase">
              <span className="alm-kick">Fase I · virtual</span>
              <h3>La búsqueda en la red</h3>
              <ul>
                <li>Retos de ciberseguridad y acertijos repartidos en distintos sistemas y páginas, cada uno con su propio misterio lovecraftiano.</li>
                <li>Todo empieza el 1 de noviembre, cuando se revela la primera pista.</li>
                <li>Cada sistema que vulneras o acertijo que resuelves te da la pista del siguiente, hasta llegar a la respuesta.</li>
                <li>Durante el mes se liberan material y talleres para quienes empiezan desde cero.</li>
                <li>Investigas al autor y a la persona mientras aprendes cómo se rompen los sistemas.</li>
              </ul>
              <p className="alm-quien">Todos<small>participación abierta</small></p>
            </div>
            <div className="alm-corte" aria-label="Corte: clasifican los 8 mejores"><b>8</b><span>los mejores<br />clasifican</span></div>
            <div className="alm-fase final">
              <span className="alm-kick">Fase II · presencial</span>
              <h3>La noche final</h3>
              <ul>
                <li>Los 8 clasificados se infiltran en persona en el último sistema.</li>
                <li>Lo que aprendiste en la Fase I será tu única ventaja.</li>
                <li>Ahí se define quién gana.</li>
              </ul>
              <p className="alm-quien">1<small>ganador</small></p>
            </div>
          </div>
        </div>
      </section>

      <section className="alm-sec alm-banda" id="retos">
        <div className="alm-wrap">
          <div className="alm-panel alm-intro">
            <h2>Seis maneras de romper un sello.</h2>
            <p>Los misterios se esconden detrás de retos de distintas áreas de la ciberseguridad. Algunos se resuelven con lógica y paciencia; otros, con una terminal.</p>
          </div>
          <div className="alm-retos">
            <div className="alm-cats">
              {CATEGORIAS.map((c) => (
                <article key={c.area} className="alm-cat"><span>{c.area}</span><h3>{c.nombre}</h3><p>{c.texto}</p></article>
              ))}
            </div>
            <div>
              <div className="alm-term">
                <div className="alm-term-barra"><span>investigador@arkham:~</span><span>ejemplo ilustrativo</span></div>
                <Terminal lineas={SESION} etiqueta="Ejemplo de un reto: encontrar un archivo oculto y decodificar su mensaje en base64" />
              </div>
              <p className="alm-regla"><b>Regla de oro:</b> solo se ataca lo que es parte del evento. Cada sistema de la búsqueda fue construido para que intentes entrar; cualquier otro está fuera de los límites.</p>
            </div>
          </div>
          <div className="alm-aprende">
            <span aria-hidden="true">&gt;_</span>
            <div>
              <h3>¿Nunca has hackeado nada? Empieza aquí.</h3>
              <p>Durante noviembre liberaremos material y talleres para quienes no tienen experiencia en ciberseguridad. Aprendes las bases mientras avanza la búsqueda, y nadie se queda fuera por empezar desde cero.</p>
            </div>
            <a className="alm-boton alm-boton--2" href="#ficha">Ver ficha</a>
          </div>
        </div>
      </section>

      <section className="alm-sec alm-banda" id="expediente">
        <div className="alm-wrap">
          <div className="alm-exp-top">
            <h2>Expediente H. P. L.</h2>
            <p>Lo que vas a investigar. Ninguna respuesta está aquí; las preguntas sí.</p>
          </div>
          <div className="alm-archivos">
            {ARCHIVOS.map((a) => (
              <article key={a.n} className="alm-archivo"><span className="n">Archivo {a.n}</span><span className="alm-sello">{a.sello}</span><h3>{a.titulo}</h3><p>{a.texto}</p></article>
            ))}
          </div>
          <div className="alm-panel alm-linea">
            <h3>Providence, 1890 – 1937</h3>
            <ol>{LINEA.map(([y, t, k]) => <li key={y} className={k ? 'k' : undefined}><b>{y}</b><span>{t}</span></li>)}</ol>
            <p className="alm-nota">Sus cartas y algunos de sus relatos también muestran ideas racistas y xenófobas. Entender al autor incluye entender eso, y forma parte de la conversación crítica actual sobre su obra.</p>
          </div>
        </div>
      </section>

      <section className="alm-sec alm-banda" id="ficha">
        <div className="alm-wrap alm-cta">
          <div>
            <h2>Abre el expediente antes de que se cierre.</h2>
            <p className="alm-sub" style={{ fontSize: 19, marginTop: 18 }}>No necesitas haber leído a Lovecraft ni tener experiencia en ciberseguridad: durante noviembre habrá material y talleres para aprender desde cero. Solo trae curiosidad, paciencia y ganas de seguir un rastro hasta el final.</p>
            <p className="alm-sub">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
            <div className="alm-org alm-org--firma"><small>Organiza</small><img src="/apiwars/undefined-events.webp" alt="undefined_events" width={297} height={52} /></div>
          </div>
          <Ficha sede={sede} modalidad={modalidad}>
            <Link className="alm-boton" href={registro}>{abiertas ? 'Ir al registro' : 'Crear mi cuenta · El registro abre pronto'}</Link>
          </Ficha>
        </div>
      </section>
    </div>
  );
}
