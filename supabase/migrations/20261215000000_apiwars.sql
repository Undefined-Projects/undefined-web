-- ════════════════════════════════════════════════════════════════════
-- Minecraft APIs Wars
--   · Fase 1: taller de AWS y APIs que imparte AWS UACH (montar un servidor de Minecraft en AWS
--     y controlarlo con APIs). Fase 2, acto seguido: el concurso de Undefined, donde cada equipo
--     mueve a su bot de Mineflayer solo mandando peticiones al servidor.
--   · Su página vive en /apiwars. Mientras esté en estado "Próxima", /eventos/minecraft-apis-wars
--     redirige ahí; al abrir inscripciones en /admin, esa ruta muestra el registro general por equipos.
--   · Fecha (marzo 2027, día por confirmar), sede, cupo y tamaño de equipo se capturan en /admin.
--   · contenido.carrusel: ilustración de la mina para su pantalla del carrusel de inicio
--     (generada con scripts/apiwars-pixel.py, misma paleta y escala que las del HackMeThon).
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, nombre, descripcion, estado, modalidad, calificacion, contenido)
values (
  'minecraft-apis-wars', 'concurso', 'Minecraft APIs Wars',
  'Taller de AWS y APIs con AWS UACH y, justo después, un concurso de Undefined: cada equipo mueve a su bot en un mundo de Minecraft solo mandando peticiones a un servidor en AWS. No necesitas conocimiento previo.',
  'proxima', 'equipos', 'puntos',
  $json${
    "subtitulo": "Taller de AWS y APIs + concurso · Marzo 2027",
    "lema": "Tu código juega. Tú no tocas el teclado.",
    "intro": "En la fase 1, AWS UACH te enseña a montar un servidor de Minecraft en AWS y a controlarlo con APIs. En cuanto termina el taller arranca la fase 2: el concurso de Undefined, donde nadie toca el juego y cada equipo mueve a su bot solo con peticiones.",
    "datos": [["Cuándo", "Marzo 2027, día por confirmar"], ["Taller", "AWS UACH"], ["Concurso", "Undefined"], ["Premio", "Por definir"]],
    "carrusel": "/images/eventos/apiwars-mina.webp"
  }$json$::jsonb
)
on conflict (slug) do nothing;
