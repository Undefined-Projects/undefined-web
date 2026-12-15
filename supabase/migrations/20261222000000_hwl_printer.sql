-- ════════════════════════════════════════════════════════════════════
-- Hardware Labs · The Making Of A Printer (escena 02 de la serie The Making Of)
--   · Abrir una impresora y entender cómo llega la tinta al papel: rodillos, motores y cabezal, el
--     camino de la hoja y del archivo a la hoja impresa.
--   · Su página vive en /hardwarelabs/the-making-of-a-printer (registro en .../registro). Mientras esté
--     en estado "Próxima", /eventos/hwl-the-making-of-a-printer redirige ahí. La serie completa está en
--     lib/hwl-talleres.ts (sin número de taller por ahora).
--   · Tipo taller, solo asistencia, individual. Fecha, sede y cupo se capturan en /admin.
--   · contenido.carrusel: la impresora que imprime una impresora (generada con scripts/hwl-pixel.py).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hwl-the-making-of-a-printer', 'taller', 'The Making Of A Printer',
  'Hardware Labs · The Making Of: abre una impresora y entiende cómo llega la tinta al papel. Rodillos, motores y cabezal, el camino de la hoja y del archivo a la hoja impresa.',
  'proxima', 'individual', 'asistencia', 1, 1,
  $json${
    "subtitulo": "Hardware Labs · The Making Of · Escena 02",
    "lema": "Abre una impresora y entiende cómo llega la tinta al papel.",
    "intro": "Entre el clic de imprimir y la hoja hay motores, rodillos, sensores y un cabezal que dispara miles de gotas por segundo. En este taller abres una impresora y entiendes cómo funciona cada pieza.",
    "datos": [["Serie", "Hardware Labs · The Making Of"], ["Escena", "02"], ["Fecha", "Por definir"], ["Trae", "Tu laptop"]],
    "carrusel": "/images/eventos/hwl-printer.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
