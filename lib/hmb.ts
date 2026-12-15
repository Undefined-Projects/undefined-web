import 'server-only';
import { getEvento, type Evento } from './eventos';

/** Hack My Business vive en /hackmybusiness (3 talleres de ciberseguridad y un mini concurso). */
export const HMB_SLUG = 'hack-my-business';
export const HMB_RUTA = '/hackmybusiness';

/** El evento; si la base no responde, la página se muestra igual con "por definir". */
export async function getHMB(): Promise<Evento | null> {
  try {
    return await getEvento(HMB_SLUG);
  } catch {
    return null;
  }
}
