/**
 * Contenido editorial de un evento (columna `eventos.contenido`, jsonb).
 * Todo es opcional: la página muestra solo los paneles que tengan datos.
 * Ejemplo completo: supabase/contenido/hackmethon-2.json
 */
export type Par = [string, string];
/** Un aliado: solo su nombre, o nombre + logo (ruta en /public o URL) y enlace opcional. */
export type Aliado = string | { nombre: string; logo?: string; url?: string };
export type Encuesta = {
  n: number; fuente?: string; tiles?: Par[];
  calificaciones?: { titulo: string; promedio: string; barras: [string, number][] }[];
  favorito?: [string, number][];
  dificultad?: { nota?: string; fases: [string, string, string, number][] };
  comprension?: { promedio: string; texto: string };
  dificil?: [string, number][]; mejoras?: [string, number][]; citas?: string[];
  conclusiones?: { funciono?: string[]; ajustar?: string[]; proxima?: string[] };
};
export type ContenidoEvento = {
  subtitulo?: string;
  /** Ilustración de fondo para la pantalla del carrusel del inicio (PNG/WebP transparente). Si falta, se usa el póster. */
  carrusel?: string;
  monitor?: string;
  paciente_linea?: string;
  lema?: string;
  intro?: string;
  datos?: Par[];
  historia?: { titulo?: string; expediente?: Par[]; parrafos?: string[] };
  fases?: { titulo?: string; texto?: string; puntos?: Par[] };
  roles?: { titulo?: string; texto?: string; puestos?: { nombre: string; concedido: string; denegado: string; texto: string }[] };
  quirofano?: { titulo?: string; parrafos?: string[]; datos?: Par[]; mapa?: string };
  protocolo?: { titulo?: string; texto?: string; tiempos?: [string, string, string][] };
  registro?: { texto?: string; ayuda?: Par; responsiva?: string[]; fotos?: string };
  faq?: Par[];
  /** Resumen después del evento (página /eventos/<slug>). */
  resumen?: { titulo?: string; parrafos?: string[]; destacados?: Par[]; video?: string; /** Carpeta con todas las fotos (botón "Ver en Google Drive"). */ fotos_drive?: string;
    /** Cómo fue la noche: [horario, título, descripción]. */
    cronologia?: [string, string, string][];
    /** Premios: "1" | "2" | "3" por lugar, el nombre de un equipo para premios especiales, y "bypass" para la final del minijuego. */
    premios?: Record<string, string>;
    /** Nombres de los integrantes de equipos premiados, para el podio: { "Equipo": ["Nombre", …] }. */
    integrantes?: Record<string, string[]>;
    /** El juego: intro, puestos [nombre, apodo, qué hace], recorrido [parte, fase, concepto, descripción], la sala [título, texto]. */
    /** Encuesta de salida, ya agregada (respuestas anónimas). Forma en components/EncuestaEvento.tsx. */
    encuesta?: Encuesta;
    /** Estadística de asistentes, ya agregada (sin nombres; grupos de menos de 5 personas agrupados). */
    asistentes?: { fuente?: string; tiles?: Par[]; grupos?: { titulo: string; total: number; nota?: string; tipo?: 'barras' | 'split'; barras: [string, number][] }[] };
    juego?: { titulo?: string; intro?: string[]; puestos?: [string, string, string][]; recorrido?: [string, string, string, string][]; sala?: Par[] };
    /**
     * Premios anunciados: [equipo tal como está registrado, tipo, descripción opcional].
     * Tipos: "1" | "2" | "3" (podio), "mencion" (mención honorífica), "especial" (premio especial: usa la descripción).
     */
    reconocimientos?: [string, '1' | '2' | '3' | 'mencion' | 'especial', string?][] };
  /** Quién organiza y quién apoya (franja de aliados del resumen). */
  aliados?: { organizan?: Aliado[]; apoyan?: Aliado[] };
  cierre?: string;
  organizan?: string;
};

/** Lee el jsonb sin confiar en su forma: lo que no sea objeto se ignora. */
export const leerContenido = (v: unknown): ContenidoEvento | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as ContenidoEvento) : null;
