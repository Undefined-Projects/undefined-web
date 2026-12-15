-- ════════════════════════════════════════════════════════════════════
-- Hardware Labs · Taller 03: Computer Vision
--   · Enseñar a una cámara a detectar botellas defectuosas sobre Undefined Labs, el simulador de línea
--     de inspección del grupo: cámaras virtuales, visión clásica y redes neuronales, y un marcador.
--   · Su página vive en /hardwarelabs/computer-vision (registro en /hardwarelabs/computer-vision/registro).
--     Mientras esté en estado "Próxima", /eventos/hwl-computer-vision redirige ahí. La serie completa está
--     en lib/hwl-talleres.ts.
--   · Tipo taller, solo asistencia, individual. Fecha, sede y cupo se capturan en /admin.
--   · contenido.carrusel: la línea de inspección (generada con scripts/hwl-pixel.py).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hwl-computer-vision', 'taller', 'Computer Vision',
  'Hardware Labs · Taller 03: enseña a una cámara a detectar botellas defectuosas. Cámaras virtuales en Undefined Labs, visión clásica y redes neuronales, y un marcador para competir.',
  'proxima', 'individual', 'asistencia', 1, 1,
  $json${
    "subtitulo": "Hardware Labs · Taller 03",
    "lema": "Enseña a una cámara a detectar botellas defectuosas.",
    "intro": "En este taller entras a Undefined Labs, una línea de producción virtual, y programas el modelo que decide qué botellas pasan y cuáles se tiran. Después lo pones a competir.",
    "datos": [["Serie", "Hardware Labs · 03"], ["Herramienta", "Undefined Labs"], ["Fecha", "Por definir"], ["Trae", "Tu laptop"]],
    "carrusel": "/images/eventos/hwl-vision.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
