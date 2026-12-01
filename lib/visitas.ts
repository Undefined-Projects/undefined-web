import { SECTIONS } from './sections';

/**
 * Ruta que se cuenta para una página: sin query, en minúsculas, y los perfiles juntos (/hackers/*).
 * Devuelve null para lo que no se cuenta (admin, panel de contenido, API).
 */
export function rutaDeVisita(pathname: string): string | null {
  let r = (pathname.split('?')[0] || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (/^\/(admin|keystatic|api|auth)(\/|$)/.test(r)) return null;
  if (r.startsWith('/hackers/')) r = '/hackers/*';
  if (r.startsWith('/verificar/')) r = '/verificar/*';
  if (r.startsWith('/constancias/')) return null;
  return /^\/[a-z0-9/_*-]{0,100}$/.test(r) ? r : null;
}

const NOMBRES: Record<string, string> = {
  '/': 'Inicio', '/hackmethon': 'HackMeThon · registro', '/eventos/hackmethon-2': 'HackMeThon 2.0 · resumen', '/eventos/hackmethon-1': 'HackMeThon 1',
  '/hackers/*': 'Perfiles de la comunidad', '/entrar': 'Entrar', '/registro': 'Crear cuenta', '/cuenta': 'Tu cuenta', '/privacidad': 'Aviso de privacidad',
  '/verificar/*': 'Verificar constancias',
};
/** Nombre legible de una ruta para el panel de organizadores. */
export function nombreDeRuta(ruta: string): string {
  if (NOMBRES[ruta]) return NOMBRES[ruta];
  const s = SECTIONS.find((x) => x.path === ruta);
  if (s) return s.title;
  if (ruta.startsWith('/eventos/')) return `Evento · ${ruta.slice(9)}`;
  return ruta;
}
