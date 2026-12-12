-- ════════════════════════════════════════════════════════════════════
-- A Lovecraftian Mystery
--   · Búsqueda de ciberseguridad y acertijos con temática de H. P. Lovecraft, todo noviembre de 2027.
--     Fase I virtual y abierta a todos (la primera pista se revela el lunes 1 de noviembre);
--     los 8 mejores pasan a la Fase II, la final presencial. Durante el mes hay material y talleres
--     para quienes empiezan desde cero.
--   · Su página vive en /lovecraftianmystery (registro en /lovecraftianmystery/registro). Mientras esté
--     en estado "Próxima", /eventos/a-lovecraftian-mystery redirige ahí; al abrir inscripciones en /admin,
--     esa ruta muestra el registro general.
--   · Modalidad individual de manera provisional (se cambia en /admin si se juega por equipos).
--     Sede, fecha de la final, cupo y premio se capturan en /admin.
--   · contenido.carrusel: ilustración de R'lyeh para su pantalla del carrusel de inicio
--     (generada con scripts/lovecraft-pixel.py, misma paleta y escala que las del HackMeThon).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, inicia_en, termina_en, contenido)
values (
  'a-lovecraftian-mystery', 'concurso', 'A Lovecraftian Mystery',
  'Búsqueda de ciberseguridad con temática de H. P. Lovecraft: te infiltras en sistemas creados para el evento y resuelves acertijos. La fase virtual es abierta a todos y los 8 mejores pasan a la final presencial. Habrá material y talleres para empezar desde cero.',
  'proxima', 'individual', 'puntos', 1, 1,
  '2027-11-01 00:00:00-06', '2027-11-30 23:59:00-06',
  $json${
    "subtitulo": "Ciberseguridad y acertijos · Noviembre 2027",
    "lema": "Lo que no está muerto puede yacer eternamente.",
    "intro": "Sistemas que no deberían existir guardan los secretos de un autor que murió casi desconocido. En la Fase I, virtual y abierta a todos, te infiltras, rompes cifrados y sigues pistas de un servidor a otro desde el 1 de noviembre. Los 8 mejores pasan a la final presencial.",
    "datos": [["Cuándo", "Todo noviembre 2027"], ["Primera pista", "Lunes 1 de noviembre"], ["Clasifican", "Los 8 mejores a la final presencial"], ["Premio", "Por definir"]],
    "carrusel": "/images/eventos/lovecraft-rlyeh.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
