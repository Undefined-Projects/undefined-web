import 'server-only';
import { getEvento, type Evento } from './eventos';
import { tallerHWL, type TallerHWL } from './hwl-talleres';

export * from './hwl-talleres';

/** El taller y su evento; si la base no responde, la página se muestra igual con "por definir". */
export async function getTallerHWL(clave: string): Promise<{ taller: TallerHWL; ev: Evento | null }> {
  const taller = tallerHWL(clave);
  if (!taller) throw new Error(`Taller de Hardware Labs desconocido: ${clave}`);
  try {
    return { taller, ev: await getEvento(taller.slug) };
  } catch {
    return { taller, ev: null };
  }
}
