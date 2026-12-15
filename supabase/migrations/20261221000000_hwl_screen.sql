-- ════════════════════════════════════════════════════════════════════
-- Hardware Labs · The Making Of A Screen (escena 01 de la serie The Making Of)
--   · Construir una pantalla de LEDs: cómo funciona una matriz LED, cablear y soldar el panel, y
--     programar texto y animaciones.
--   · Su página vive en /hardwarelabs/the-making-of-a-screen (registro en .../registro). Mientras esté en
--     estado "Próxima", /eventos/hwl-the-making-of-a-screen redirige ahí. La serie completa está en
--     lib/hwl-talleres.ts (sin número de taller por ahora).
--   · Tipo taller, solo asistencia, individual. Fecha, sede y cupo se capturan en /admin.
--   · contenido.carrusel: el panel de LEDs (generado con scripts/hwl-pixel.py).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hwl-the-making-of-a-screen', 'taller', 'The Making Of A Screen',
  'Hardware Labs · The Making Of: construye una pantalla de LEDs y haz que diga lo que quieras. Cómo funciona una matriz LED, cablear y soldar el panel, y programar texto y animaciones.',
  'proxima', 'individual', 'asistencia', 1, 1,
  $json${
    "subtitulo": "Hardware Labs · The Making Of · Escena 01",
    "lema": "Construye una pantalla de LEDs y haz que diga lo que quieras.",
    "intro": "Los letreros de las tiendas y las pantallas gigantes funcionan igual: miles de LEDs en una cuadrícula. En este taller armas la tuya, la sueldas, la conectas y la programas.",
    "datos": [["Serie", "Hardware Labs · The Making Of"], ["Escena", "01"], ["Fecha", "Por definir"], ["Trae", "Tu laptop"]],
    "carrusel": "/images/eventos/hwl-screen.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
