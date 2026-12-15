-- ════════════════════════════════════════════════════════════════════
-- Hardware Labs · Taller 02: Mi Primer IoT
--   · Conectar sensores a internet: leer sensores con un ESP32, enviar los datos por WiFi y verlos en
--     vivo en un dashboard propio, desde cero.
--   · Su página vive en /hardwarelabs/mi-primer-iot (registro en /hardwarelabs/mi-primer-iot/registro).
--     Mientras esté en estado "Próxima", /eventos/hwl-mi-primer-iot redirige ahí. La serie completa está
--     en lib/hwl-talleres.ts.
--   · Tipo taller, solo asistencia, individual. Fecha, sede y cupo se capturan en /admin.
--   · contenido.carrusel: la planta conectada (generada con scripts/hwl-pixel.py).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hwl-mi-primer-iot', 'taller', 'Mi Primer IoT',
  'Hardware Labs · Taller 02: conecta sensores a internet y mira tus datos en vivo. Lee sensores con un ESP32, envía los datos por WiFi y arma tu propio dashboard.',
  'proxima', 'individual', 'asistencia', 1, 1,
  $json${
    "subtitulo": "Hardware Labs · Taller 02",
    "lema": "Conecta sensores a internet y mira tus datos en vivo.",
    "intro": "Una planta que te avisa cuando tiene sed. En este taller conectas sensores a un ESP32, mandas sus lecturas por WiFi y las ves en vivo en tu propio dashboard.",
    "datos": [["Serie", "Hardware Labs · 02"], ["Nivel", "Desde cero"], ["Fecha", "Por definir"], ["Trae", "Tu laptop"]],
    "carrusel": "/images/eventos/hwl-iot.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
