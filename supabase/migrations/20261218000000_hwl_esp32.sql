-- ════════════════════════════════════════════════════════════════════
-- Hardware Labs · Taller 01: ESP32 para principiantes
--   · Primer taller de la serie Hardware Labs (talleres de hardware). Programar un ESP32, encender LEDs,
--     leer sensores y conectarlo a WiFi, desde cero.
--   · Su página vive en /hardwarelabs/esp32 (registro en /hardwarelabs/esp32/registro). Mientras esté
--     en estado "Próxima", /eventos/hwl-esp32-para-principiantes redirige ahí; al abrir inscripciones en
--     /admin, esa ruta muestra el registro general. La serie completa está en lib/hwl-talleres.ts.
--   · Tipo taller, solo asistencia, individual. Fecha, sede y cupo se capturan en /admin.
--   · contenido.carrusel: el banco de trabajo del ESP32 para su pantalla del carrusel de inicio
--     (generado con scripts/hwl-pixel.py, misma paleta y escala que las del HackMeThon).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hwl-esp32-para-principiantes', 'taller', 'ESP32 para principiantes',
  'Hardware Labs · Taller 01: tu primer microcontrolador desde cero. Programa un ESP32, enciende LEDs, lee sensores y conéctalo a WiFi. Sin experiencia previa.',
  'proxima', 'individual', 'asistencia', 1, 1,
  $json${
    "subtitulo": "Hardware Labs · Taller 01",
    "lema": "Tu primer microcontrolador, desde cero.",
    "intro": "Una placa del tamaño de un chicle que se conecta a WiFi, lee sensores y enciende lo que le pidas. En este taller la programas por primera vez, armas tus primeros circuitos y la conectas a internet.",
    "datos": [["Serie", "Hardware Labs · 01"], ["Nivel", "Desde cero"], ["Fecha", "Por definir"], ["Trae", "Tu laptop"]],
    "carrusel": "/images/eventos/hwl-esp32.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
