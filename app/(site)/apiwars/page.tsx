import type { Metadata } from 'next';
import Link from 'next/link';
import '../hackmethon/hm3.css';
import './apiwars.css';
import { MundoMinero } from '@/components/apiwars/MundoMinero';
import { Terminal, type Linea } from '@/components/apiwars/Terminal';
import { BOT_PIEZAS, mapaArena } from '@/components/apiwars/pixel';
import { Digitos } from '@/components/hm3/Digitos';
import { fuentesHM3 } from '@/components/hm3/fuentes';
import { APW_SLUG, getAPW } from '@/lib/apiwars';
import { fechaCorta } from '@/lib/hora';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Minecraft APIs Wars',
  description:
    'Taller de AWS UACH donde aprendes a montar un servidor de Minecraft en AWS y a controlarlo con APIs, seguido de un concurso de Undefined donde cada equipo mueve a su bot solo mandando peticiones al servidor.',
};

const POR_DEFINIR = 'POR DEFINIR';

const TEMARIO = [
  { mod: 'MÓDULO 1', tag: 'HOSTING', nombre: 'TU SERVIDOR EN AWS', texto: 'Levanta un servidor de Minecraft en una máquina virtual de AWS, abre los puertos y entra a jugar desde tu computadora.' },
  { mod: 'MÓDULO 2', tag: 'APIs', nombre: 'APIs Y CRUD', texto: 'Qué es una API, qué hace cada verbo y cómo se arma una petición en Postman, con el personaje reaccionando en vivo.' },
  { mod: 'MÓDULO 3', tag: 'INTEGRACIÓN', nombre: 'TODO CONECTADO', texto: 'Une la API con tu servidor usando Mineflayer, un bot que juega por ti. Es el recorrido de abajo.' },
];

const RECORRIDO = [
  { n: '01', tag: 'CLIENTE', nombre: 'TU PETICIÓN', texto: 'La armas en Postman o en la consola del evento y le das Enviar.' },
  { n: '02', tag: 'AWS', nombre: 'API GATEWAY', texto: 'La puerta de entrada: revisa tu API key y cuántas peticiones llevas.' },
  { n: '03', tag: 'AWS', nombre: 'LAMBDA', texto: 'Valida tu petición y le pasa la orden al bot de tu equipo.' },
  { n: '04', tag: 'PUENTE', nombre: 'MINEFLAYER', texto: 'Un bot que entra al servidor como jugador y cumple la orden: camina, pica o coloca.' },
  { n: '05', tag: 'JUEGO', nombre: 'MINECRAFT', texto: 'Tu personaje se mueve en el mundo, en vivo frente a todos.' },
];

const VERBOS = [
  { verbo: 'GET', ruta: '/personaje', crud: 'READ', nombre: 'CONSULTAR', texto: 'Lee dónde está tu personaje, qué trae en el inventario y qué bloques tiene alrededor.' },
  { verbo: 'POST', ruta: '/bloques', crud: 'CREATE', nombre: 'COLOCAR', texto: 'Crea un bloque nuevo en el mundo: muros, puentes, escaleras o trampas.' },
  { verbo: 'PUT', ruta: '/personaje/posicion', crud: 'UPDATE', nombre: 'MOVER', texto: 'Actualiza la posición de tu personaje y míralo caminar hasta la coordenada.' },
  { verbo: 'DEL', ruta: '/bloques', crud: 'DELETE', nombre: 'ROMPER', texto: 'Borra un bloque del mundo: mina minerales o tumba la defensa de otro equipo.' },
];

const PETICION: Linea[] = [
  { ms: 18, partes: [['k', 'PUT'], ['', ' '], ['c', '{{servidor}}/v1/personaje/posicion']] },
  { ms: 12, partes: [['d', 'x-api-key:'], ['', ' '], ['g', '••••••••••••••EQ07']] },
  { ms: 14, partes: [['d', 'body:'], ['', ' {'], ['c', '"x"'], ['', ': '], ['p', '128'], ['', ', '], ['c', '"y"'], ['', ': '], ['p', '64'], ['', ', '], ['c', '"z"'], ['', ': '], ['p', '-34'], ['', '}']] },
  { ms: 4, partes: [] },
  { ms: 8, partes: [['o', '200 OK'], ['d', '  · 182 ms']] },
  { ms: 2, partes: [['', '{']] },
  { ms: 6, partes: [['', '  '], ['c', '"accion"'], ['', ': '], ['g', '"mover"'], ['', ',']] },
  { ms: 6, partes: [['', '  '], ['c', '"posicion"'], ['', ': {'], ['c', '"x"'], ['', ': '], ['p', '128'], ['', ', '], ['c', '"y"'], ['', ': '], ['p', '64'], ['', ', '], ['c', '"z"'], ['', ': '], ['p', '-34'], ['', '},']] },
  { ms: 6, partes: [['', '  '], ['c', '"bot"'], ['', ': '], ['g', '"EQUIPO-07"'], ['', ',']] },
  { ms: 6, partes: [['', '  '], ['c', '"peticiones_restantes"'], ['', ': '], ['p', '41']] },
  { ms: 2, partes: [['', '}']] },
  { ms: 10, partes: [['d', '# en la pantalla: tu personaje camina hasta ahí']] },
];

const BOTS: [string, string][] = [['EQUIPO-03', '#8fdcff'], ['EQUIPO-07', '#ff5cc0'], ['EQUIPO-12', '#7dff9f'], ['EQUIPO-15', '#ffcc33']];
const VETAS: [number, number, boolean][] = [[3, 3, true], [11, 2, false], [13, 9, false], [6, 12, true], [2, 9, false]];
const RONDAS: [string, string][] = [['R-01', 'PUT · LLEGA A LA COORDENADA'], ['R-02', 'DELETE · MINA LA VETA'], ['R-03', 'POST · CONSTRUYE LA ESTRUCTURA'], ['R-04', 'CRUD · BATALLA FINAL']];

const PASOS = [
  { fase: 'FASE 1', tag: 'LEARN', n: '01', nombre: 'FASE 1 · TALLER', texto: 'Con AWS UACH montas un servidor de Minecraft en AWS y aprendes qué hace cada verbo CRUD y cómo viaja una petición.' },
  { fase: 'TRANSICIÓN', tag: 'AUTH', n: '02', nombre: 'RECIBE TU BOT', texto: 'Al cerrar el taller, cada equipo recibe su bot y una API key que solo controla a ese bot. Así funcionan los permisos en la nube.' },
  { fase: 'FASE 2', tag: 'DEPLOY', n: '03', nombre: 'FASE 2 · CONCURSO', texto: 'Sin pausa, a la arena de Undefined. El mundo, la tabla de posiciones y el registro de peticiones se proyectan en tiempo real.' },
];

/** El bot de un equipo en SVG (mismas piezas que el del fondo), con su color en visor y pecho. */
function Bot({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 12 16" shapeRendering="crispEdges" aria-hidden="true">
      {BOT_PIEZAS.map(([x, y, w, h, c], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={c === 'v' ? color : c} />)}
    </svg>
  );
}

const LogoAWS = ({ alto }: { alto: number }) => <img className="apw-logo" src="/apiwars/aws-uach.webp" alt="AWS UACH" width={Math.round((alto * 170) / 144)} height={alto} />;
const LogoUndefined = ({ alto }: { alto: number }) => <img className="apw-logo" src="/apiwars/undefined-events.webp" alt="undefined_events" width={Math.round((alto * 685) / 120)} height={alto} />;

/**
 * /apiwars — Minecraft APIs Wars: taller de AWS y APIs (AWS UACH) y, acto seguido, el concurso (Undefined).
 * La página entera es una excavación: el fondo (components/apiwars/MundoMinero) baja con el scroll hasta el bedrock.
 * Fecha, sede, cupo, tamaño de equipo y estado salen del evento "minecraft-apis-wars" (se editan en /admin);
 * lo que falte dice "por definir". Las inscripciones usan el flujo general de /eventos/minecraft-apis-wars.
 */
export default async function Page() {
  const ev = await getAPW();
  const abiertas = ev?.estado === 'inscripciones';
  const fecha = ev?.inicia_en ? fechaCorta(ev.inicia_en).toUpperCase() : null;
  const sede = ev?.sede?.toUpperCase() ?? null;
  const equipo = abiertas && ev ? (ev.equipo_min === ev.equipo_max ? `${ev.equipo_max} PERSONAS` : `DE ${ev.equipo_min} A ${ev.equipo_max} PERSONAS`) : null;
  const cupo = ev?.cupo ? `${ev.cupo} EQUIPOS` : null;
  const registro = abiertas ? `/eventos/${APW_SLUG}` : '/registro?next=/apiwars';
  const mapa = mapaArena();

  return (
    <div className={`hm3 apw ${fuentesHM3}`}>
      <MundoMinero medidor />

      <section className="hm3-sec hm3-portada" id="inicio">
        <div className="hm3-wrap">
          <div className="hm3-heroe">
            <div className="hm3-firma">Minecraft</div>
            <h1>APIs<br /><span className="apw-rosa">WARS</span></h1>
            <p className="hm3-tag">Taller de AWS y APIs + concurso en un mismo evento</p>
            <div className="hm3-caja hm3-tarjeta">
              <div className="hm3-barra"><span><span className="hm3-led" />UNDEF-OS V1.0</span><span>SERVIDOR DE BATALLA</span></div>
              <Digitos texto="200" />
              <p className="hm3-grabado">OK · SERVIDOR EN LÍNEA</p>
              <dl className="hm3-datos">
                <dt>FECHA</dt><dd>{fecha ?? 'MARZO 2027'}</dd>
                <dt>SEDE</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
                <dt>PREMIO</dt><dd className="tbd apw-ancho">{POR_DEFINIR}</dd>
              </dl>
              <div className="hm3-acciones">
                <Link className="hm3-boton" href={registro}>{abiertas ? 'INSCRIBIRSE' : 'REGISTRO'}</Link>
                <a className="hm3-boton hm3-boton--2" href="#taller">VER TALLER</a>
              </div>
            </div>
            <div className="apw-orgs">
              <div className="apw-org"><small>FASE 1 · TALLER</small><LogoAWS alto={40} /></div>
              <i className="apw-sep" aria-hidden="true" />
              <div className="apw-org"><small>FASE 2 · CONCURSO</small><LogoUndefined alto={40} /></div>
            </div>
          </div>
        </div>
        <a className="hm3-baja" href="#mision">▼ DESPLAZA PARA CAVAR</a>
      </section>

      <section className="hm3-sec hm3-hondo" id="mision">
        <div className="hm3-wrap hm3-mision">
          <div>
            <p className="hm3-kick">&gt; BRIEFING DEL EVENTO</p>
            <h2>Primero aprendes. Justo después, compites.</h2>
            <p className="hm3-lead">Minecraft APIs Wars se juega en dos fases seguidas. En la fase 1, el taller que imparte AWS UACH, aprendes a montar tu propio servidor de Minecraft en AWS y a controlarlo con APIs, con algo que se entiende a la primera: cada petición que mandas hace que tu personaje haga algo en el mundo.</p>
            <p className="hm3-lead">En cuanto termina el taller arranca la fase 2: el concurso presencial que organiza Undefined. Nadie toca el juego; los equipos solo hablan con un servidor en AWS, y ese servidor es el que hace que las cosas pasen dentro de Minecraft.</p>
          </div>
          <div className="hm3-cifras apw-hud">
            <div><Digitos texto="2" /><span>FASES SEGUIDAS: TALLER Y CONCURSO</span></div>
            <div><Digitos texto="4" /><span>VERBOS CRUD</span></div>
            <div><Digitos texto="1" /><span>BOT POR EQUIPO</span></div>
            <div><Digitos texto="0" /><span>CONOCIMIENTO PREVIO NECESARIO</span></div>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="taller">
        <div className="hm3-wrap">
          <p className="hm3-kick">&gt; FASE 1 · TALLER DE AWS Y APIs</p>
          <h2>Monta tu servidor. Luego muévelo con una petición.</h2>
          <p className="hm3-lead">Primero levantas un servidor de Minecraft en la nube de AWS, desde cero. Después le conectas una API y sigues una petición de principio a fin: sale de tu laptop, entra a AWS, se convierte en un comando del juego y regresa con una respuesta.</p>
          <div className="apw-firma"><div className="apw-org"><small>IMPARTE EL TALLER</small><LogoAWS alto={52} /></div></div>
          <div className="apw-temario">
            {TEMARIO.map((m, i) => (
              <div key={m.mod} className="hm3-caja apw-hud">
                <div className="hm3-barra"><span><span className="hm3-led" />{m.mod}</span><span>{m.tag}</span></div>
                <Digitos texto={String(i + 1).padStart(2, '0')} />
                <h3>{m.nombre}</h3>
                <p>{m.texto}</p>
              </div>
            ))}
          </div>
          <p className="hm3-kick apw-archk">&gt; EL RECORRIDO DE UNA PETICIÓN</p>
          <div className="apw-arch" aria-label="Recorrido de una petición: tu petición, API Gateway, Lambda, el bot de Mineflayer y el servidor de Minecraft">
            {RECORRIDO.map((r, i) => (
              <div key={r.n} className="apw-arch-paso">
                {i > 0 && <i className="apw-cable" aria-hidden="true"><s /></i>}
                <div className="hm3-caja apw-hud">
                  <div className="hm3-barra"><span><span className="hm3-led" />{r.n}</span><span>{r.tag}</span></div>
                  <h3>{r.nombre}</h3>
                  <p>{r.texto}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="apw-aux">
            <div className="hm3-caja apw-hud"><div className="hm3-barra"><span><span className="hm3-led" />DYNAMODB</span><span>DATOS</span></div><p>Guarda la posición, el inventario y los puntos de cada equipo.</p></div>
            <div className="hm3-caja apw-hud"><div className="hm3-barra"><span><span className="hm3-led" />CLOUDWATCH</span><span>LOGS</span></div><p>Registra cada petición, y la proyectamos en vivo en la pantalla grande.</p></div>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="api">
        <div className="hm3-wrap">
          <div className="apw-api-top">
            <div>
              <p className="hm3-kick">&gt; DOCUMENTACIÓN DE LA API</p>
              <h2>Cuatro verbos. Cuatro cosas que hace tu personaje.</h2>
              <p className="hm3-lead">No necesitas programar. Eliges el método, escribes la ruta, pegas tu API key y mandas. La respuesta te dice qué pasó, y en la pantalla lo ves pasar.</p>
              <p className="apw-aviso">ENDPOINTS DE EJEMPLO · LA LISTA FINAL DE COMANDOS SE PUBLICARÁ ANTES DEL EVENTO</p>
            </div>
            <div className="hm3-caja apw-hud apw-term">
              <div className="hm3-barra"><span><span className="hm3-led" />PETICIÓN · EQUIPO 07</span><span>EJEMPLO</span></div>
              <Terminal lineas={PETICION} etiqueta="Ejemplo: una petición PUT para mover al personaje y su respuesta 200 OK con la nueva posición" />
            </div>
          </div>
          <div className="apw-verbos">
            {VERBOS.map((v) => (
              <div key={v.verbo} className={`hm3-caja apw-hud apw-${v.verbo.toLowerCase()}`}>
                <div className="hm3-barra"><span><span className="hm3-led" />{v.ruta}</span><span>{v.crud}</span></div>
                <h3><span className="apw-verbo">{v.verbo}</span>{v.nombre}</h3>
                <p>{v.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="concurso">
        <div className="hm3-wrap hm3-tesoros">
          <div>
            <p className="hm3-kick">&gt; FASE 2 · CONCURSO</p>
            <h2>Nadie toca el juego. Todo pasa por AWS.</h2>
            <p className="hm3-lead">Empieza inmediatamente después del taller, con todo lo que acabas de aprender todavía fresco. Es presencial y por equipos: el mundo de Minecraft se proyecta para todos, pero la única forma de mover a tu personaje es mandar peticiones al servidor.</p>
            <p className="hm3-lead">Cada equipo controla su propio bot: un jugador de Mineflayer que entra al mundo con el nombre del equipo flotando sobre su cabeza. Todos ven a todos los bots moverse al mismo tiempo.</p>
            <div className="apw-bots" aria-label="Ejemplo de bots en la arena">
              {BOTS.map(([nombre, color]) => <figure key={nombre}><figcaption>{nombre}</figcaption><Bot color={color} /></figure>)}
            </div>
            <p className="apw-nota">Nombres de ejemplo</p>
            <p className="hm3-lead">Se juega por rondas: cada una pone a prueba lo que viste en el taller, y la última junta todo en una batalla. Spamear no sirve, porque API Gateway limita cuántas peticiones puedes hacer: hay que pensar cada una.</p>
            <div className="apw-firma"><div className="apw-org"><small>ORGANIZA EL CONCURSO</small><LogoUndefined alto={52} /></div></div>
          </div>
          <div className="hm3-caja apw-hud">
            <div className="hm3-barra"><span><span className="hm3-led" />MAPA DE LA ARENA</span><span>4 RONDAS + PREMIO</span></div>
            <div className="apw-mapa" aria-hidden="true">
              {mapa.map((c, i) => <i key={i} style={{ background: c }} />)}
              <div className="apw-escaneo" />
              {VETAS.map(([x, y, oro], i) => <b key={i} className={oro ? 'oro' : undefined} style={{ left: `${x * 6.25}%`, top: `${y * 6.25}%`, animationDelay: `${-(y / 16) * 4 - 0.1}s` }} />)}
            </div>
            <ol className="hm3-ecos apw-rondas">
              {RONDAS.map(([r, t]) => <li key={r}><Digitos texto={r} /><span>{t}</span></li>)}
              <li className="apw-premio"><Digitos texto="WIN" /><span>PREMIO · {POR_DEFINIR}</span></li>
            </ol>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="protocolo">
        <div className="hm3-wrap">
          <p className="hm3-kick">&gt; PROTOCOLO DE COMBATE</p>
          <h2>De cero a la arena en un día.</h2>
          <div className="apw-pasos">
            {PASOS.map((p) => (
              <div key={p.n} className="hm3-caja apw-hud">
                <div className="hm3-barra"><span><span className="hm3-led" />{p.fase}</span><span>{p.tag}</span></div>
                <Digitos texto={p.n} />
                <h3>{p.nombre}</h3>
                <p>{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-hondo" id="registro">
        <div className="hm3-wrap hm3-cta">
          <div>
            <p className="hm3-kick">&gt; SOLICITUD DE API KEY</p>
            <h2>Arma tu equipo y pide tu llave.</h2>
            <p className="hm3-lead">No necesitas saber programar. En el taller aprendes a montar tu servidor y a mandar peticiones; solo trae ganas de entender qué pasa cuando le das Enviar.</p>
            <p className="hm3-lead">Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
          </div>
          <div className="hm3-caja apw-hud">
            <div className="hm3-barra"><span><span className="hm3-led" />FICHA</span><span>APIs WARS</span></div>
            <dl className="hm3-datos">
              <dt>CUÁNDO</dt><dd>{fecha ?? 'MARZO 2027 · DÍA POR CONFIRMAR'}</dd>
              <dt>FORMATO</dt><dd>TALLER Y, ACTO SEGUIDO, CONCURSO</dd>
              <dt>TALLER</dt><dd>AWS UACH</dd>
              <dt>CONCURSO</dt><dd>UNDEFINED</dd>
              <dt>BOT</dt><dd>UNO POR EQUIPO, CON SU NOMBRE</dd>
              <dt>PREMIO</dt><dd className="tbd">{POR_DEFINIR}</dd>
              <dt>SEDE</dt><dd className={sede ? undefined : 'tbd'}>{sede ?? POR_DEFINIR}</dd>
              <dt>EQUIPO</dt><dd className={equipo ? undefined : 'tbd'}>{equipo ?? POR_DEFINIR}</dd>
              <dt>CUPO</dt><dd className={cupo ? undefined : 'tbd'}>{cupo ?? POR_DEFINIR}</dd>
            </dl>
            <ul className="hm3-req">
              <li>UNA LAPTOP POR EQUIPO COMO MÍNIMO</li>
              <li>POSTMAN INSTALADO O UN NAVEGADOR</li>
              <li>CERO EXPERIENCIA PROGRAMANDO</li>
            </ul>
            <Link className="hm3-boton" href={registro}>{abiertas ? 'IR AL REGISTRO' : 'CREAR MI CUENTA · EL REGISTRO ABRE PRONTO'}</Link>
          </div>
        </div>
      </section>

      <section className="hm3-sec hm3-fondo" aria-label="Fondo del mundo">
        <div className="hm3-wrap">
          <div className="hm3-caja apw-hud">
            <div className="hm3-barra"><span><span className="hm3-led" />EQUIPO 07</span><span>Y -63</span></div>
            <Digitos texto="-63" />
            <h3>CONTACTO CON BEDROCK</h3>
            <p>No se puede cavar más. Veta de diamante a la vista y lava a dos bloques: hora de pensar bien la siguiente petición.</p>
          </div>
          <div className="apw-pie">
            <div className="apw-orgs">
              <div className="apw-org"><small>TALLER</small><LogoAWS alto={36} /></div>
              <i className="apw-sep" aria-hidden="true" />
              <div className="apw-org"><small>CONCURSO</small><LogoUndefined alto={36} /></div>
            </div>
            <p>MINECRAFT APIs WARS · MARZO 2027<br />TALLER POR AWS UACH · CONCURSO POR UNDEFINED<br />EVENTO NO OFICIAL DE MINECRAFT, SIN AFILIACIÓN CON MOJANG NI MICROSOFT</p>
          </div>
        </div>
      </section>
    </div>
  );
}
