/**
 * Hardware Labs: serie de talleres de hardware. Cada taller es un evento propio (tipo taller) con su
 * página en /hardwarelabs/<clave>. Este archivo no toca la base: lo usan el middleware, rutaEdicion y
 * las revalidaciones, además de las páginas.
 */
export const HWL_RUTA = '/hardwarelabs';

export type TallerHWL = {
  clave: string;          // segmento de la ruta
  slug: string;           // slug del evento en la base
  nombre: string;
  numero: string | null;  // número dentro de Hardware Labs (null = por definir)
  serie?: 'The Making Of';
  pagina: boolean;        // ¿ya tiene su página propia?
};

export const TALLERES_HWL: TallerHWL[] = [
  { clave: 'esp32', slug: 'hwl-esp32-para-principiantes', nombre: 'ESP32 para principiantes', numero: '01', pagina: true },
  { clave: 'mi-primer-iot', slug: 'hwl-mi-primer-iot', nombre: 'Mi Primer IoT', numero: '02', pagina: true },
  { clave: 'computer-vision', slug: 'hwl-computer-vision', nombre: 'Computer Vision', numero: '03', pagina: true },
  { clave: 'the-making-of-a-screen', slug: 'hwl-the-making-of-a-screen', nombre: 'The Making Of A Screen', numero: null, serie: 'The Making Of', pagina: true },
  { clave: 'the-making-of-a-printer', slug: 'hwl-the-making-of-a-printer', nombre: 'The Making Of A Printer', numero: null, serie: 'The Making Of', pagina: true },
];

export const rutaTaller = (t: Pick<TallerHWL, 'clave'>) => `${HWL_RUTA}/${t.clave}`;
export const tallerHWL = (clave: string) => TALLERES_HWL.find((t) => t.clave === clave) ?? null;
/** El taller con página propia que corresponde a un slug de evento (si existe). */
export const tallerPorSlug = (slug: string) => TALLERES_HWL.find((t) => t.slug === slug && t.pagina) ?? null;
/** Rutas a revalidar cuando cambia un evento desde /admin. */
export const RUTAS_HWL = [HWL_RUTA, ...TALLERES_HWL.filter((t) => t.pagina).flatMap((t) => [rutaTaller(t), `${rutaTaller(t)}/registro`])];
