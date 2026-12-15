-- ════════════════════════════════════════════════════════════════════
-- Hack My Business (HMB)
--   · 3 talleres de ciberseguridad y un mini concurso: se audita un negocio ficticio ("Tu negocio")
--     como lo haría un atacante, para aprender a protegerlo. Desde cero.
--   · Su página vive en /hackmybusiness (registro en /hackmybusiness/registro). Mientras esté en
--     estado "Próxima", /eventos/hack-my-business redirige ahí; al abrir inscripciones en /admin,
--     esa ruta muestra el registro general.
--   · Tipo taller, calificación por puntos (el mini concurso lleva marcador) y modalidad individual
--     de manera provisional. Fechas, sede, cupo y premio se capturan en /admin.
--   · contenido.carrusel: la tiendita auditada para su pantalla del carrusel de inicio
--     (generada con scripts/hmb-pixel.py, misma paleta y escala que las del HackMeThon).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hack-my-business', 'taller', 'Hack My Business',
  'Tres talleres de ciberseguridad y un mini concurso: aprende a encontrar los huecos de seguridad de un negocio antes que alguien más. Desde cero, con tu laptop.',
  'proxima', 'individual', 'puntos', 1, 1,
  $json${
    "subtitulo": "3 talleres de ciberseguridad + mini concurso",
    "lema": "Piensa como atacante. Protege como dueño.",
    "intro": "Una tiendita de barrio tiene página web, wifi para clientes, punto de venta y un dueño que contesta todos sus correos. También tiene huecos. En tres talleres aprendes a encontrarlos como lo haría un atacante, y en el mini concurso lo demuestras.",
    "datos": [["Sesiones", "3 talleres + mini concurso"], ["Nivel", "Desde cero"], ["Fechas", "Por definir"], ["Premio", "Por definir"]],
    "carrusel": "/images/eventos/hmb-tienda.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
