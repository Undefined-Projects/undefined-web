import 'server-only';
import { getEvento, type Evento } from './eventos';

/** A Lovecraftian Mystery vive en /lovecraftianmystery (búsqueda de ciberseguridad en dos fases). */
export const ALM_SLUG = 'a-lovecraftian-mystery';
export const ALM_RUTA = '/lovecraftianmystery';

/** El evento; si la base no responde, la página se muestra igual con "por definir". */
export async function getALM(): Promise<Evento | null> {
  try {
    return await getEvento(ALM_SLUG);
  } catch {
    return null;
  }
}
