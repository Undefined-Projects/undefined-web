import 'server-only';
import { getEvento, type Evento } from './eventos';

/** Minecraft APIs Wars vive en /apiwars (taller de AWS UACH + concurso de Undefined). */
export const APW_SLUG = 'minecraft-apis-wars';
export const APW_RUTA = '/apiwars';

/** El evento; si la base no responde, la página se muestra igual con "por definir". */
export async function getAPW(): Promise<Evento | null> {
  try {
    return await getEvento(APW_SLUG);
  } catch {
    return null;
  }
}
