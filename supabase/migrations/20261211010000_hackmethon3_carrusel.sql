-- HackMeThon 3: ilustración de pixel art del submarino FOSA-09 en su pantalla del carrusel de inicio
-- (generada con scripts/submarino-pixel.py, misma paleta y escala que la del HackMeThon 2).
update public.eventos
set contenido = coalesce(contenido, '{}'::jsonb) || '{"carrusel": "/images/eventos/hackmethon-3-submarino.webp"}'::jsonb
where slug = 'hackmethon-3';
