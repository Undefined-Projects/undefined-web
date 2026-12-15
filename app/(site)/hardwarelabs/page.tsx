import type { Metadata } from 'next';
import Link from 'next/link';
import './hwl.css';
import { Organizan } from '@/components/hwl/Organizan';
import { Placa } from '@/components/hwl/Placa';
import { fuentesHWL } from '@/components/hwl/fuentes';
import { TALLERES_HWL, rutaTaller } from '@/lib/hwl-talleres';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Hardware Labs',
  description:
    'Hardware Labs: talleres de hardware de Undefined y Startup Chihuahua. ESP32 para principiantes, Mi Primer IoT, Computer Vision y la serie The Making Of: de no haber tocado un circuito a construir tus propios aparatos.',
};

/** Arte y lema de cada taller (las ilustraciones son las del carrusel de inicio, scripts/hwl-pixel.py). */
const FICHAS: Record<string, { arte: string; lema: string }> = {
  esp32: { arte: '/images/eventos/hwl-esp32.webp', lema: 'Tu primer microcontrolador, desde cero.' },
  'mi-primer-iot': { arte: '/images/eventos/hwl-iot.webp', lema: 'Conecta sensores a internet y mira tus datos en vivo.' },
  'computer-vision': { arte: '/images/eventos/hwl-vision.webp', lema: 'Enseña a una cámara a detectar botellas defectuosas.' },
  'the-making-of-a-screen': { arte: '/images/eventos/hwl-screen.webp', lema: 'Construye una pantalla de LEDs y haz que diga lo que quieras.' },
  'the-making-of-a-printer': { arte: '/images/eventos/hwl-printer.webp', lema: 'Abre una impresora y entiende cómo llega la tinta al papel.' },
};

/**
 * /hardwarelabs — índice de la serie Hardware Labs: una ficha por taller (con su ilustración) que lleva a
 * su página. La lista sale de lib/hwl-talleres.ts. Es la pantalla de Hardware Labs en el carrusel de inicio.
 */
export default function Page() {
  return (
    <div className={`hwl ${fuentesHWL}`}>
      <Placa fijo={0.9} />

      <section className="hwl-sec hwl-portada" id="inicio">
        <div className="hwl-wrap">
          <Organizan />
          <p className="hwl-kick">Presentan · talleres de hardware</p>
          <h1 className="hwl-marca" style={{ margin: 0 }}>
            <img className="hwl-logo" src="/hwl/hwl-logo-matraz.webp" alt="Hardware Labs" width={664} height={216} />
          </h1>
          <p className="hwl-lema">De no haber tocado un circuito a construir tus propios aparatos.</p>
          <p className="hwl-lead">Cinco talleres prácticos para programar placas, conectar sensores a internet, enseñarle a una cámara a ver y armar aparatos completos pieza por pieza. Cada uno se toma por separado y empieza desde lo básico.</p>
          <div className="hwl-fila">
            <a className="hwl-boton" href="#talleres">Ver los talleres</a>
          </div>
        </div>
      </section>

      <section className="hwl-sec hwl-banda" id="talleres">
        <div className="hwl-wrap">
          <div className="hwl-panel hwl-intro">
            <h2>Los talleres.</h2>
            <p className="hwl-sub">Elige por dónde empezar. Te registras con tu cuenta de Undefined, la misma para todos los eventos.</p>
          </div>
          <div className="hwl-indice">
            {TALLERES_HWL.map((t) => {
              const f = FICHAS[t.clave];
              return (
                <Link key={t.clave} href={rutaTaller(t)} className="hwl-ficha-taller">
                  {f && <img src={f.arte} alt="" width={320} height={330} loading="lazy" />}
                  <span className="hwl-kick">{t.numero ? `Taller ${t.numero}` : t.serie}</span>
                  <h3>{t.serie ? t.nombre.replace(`${t.serie} `, '') : t.nombre}</h3>
                  {f && <p>{f.lema}</p>}
                  <span className="hwl-ver">Ver taller →</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
