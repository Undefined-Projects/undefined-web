-- Logo de equipo (16×16, 256 caracteres 0–7 con la paleta del HackMeThon: lib/logo-equipo.ts)
-- y número de integrantes de equipos importados de un registro externo (sin cuentas en este sitio).
alter table public.equipos add column logo text check (logo is null or (char_length(logo) = 256 and logo ~ '^[0-7]+$'));
alter table public.equipos add column integrantes_externos int check (integrantes_externos is null or integrantes_externos >= 0);

create or replace view public.tabla_posiciones with (security_invoker = true) as
select
  e.id        as equipo_id,
  e.evento_id,
  e.nombre,
  e.proyecto,
  e.repo,
  e.puntos,
  ev.calificacion,
  count(a.fase_id)::int                                   as fases,
  max(a.completada_en)                                    as ultima_en,
  max(a.completada_en) - ev.inicia_en                     as tiempo,
  greatest((select count(*) from public.miembros m where m.equipo_id = e.id), coalesce(e.integrantes_externos, 0))::int as integrantes,
  case ev.calificacion
    when 'fases_tiempo' then rank() over (partition by e.evento_id order by count(a.fase_id) desc, max(a.completada_en) asc nulls last)
    when 'puntos'       then rank() over (partition by e.evento_id order by e.puntos desc nulls last)
  end::int as posicion,
  e.logo
from public.equipos e
join public.eventos ev on ev.id = e.evento_id
left join public.avances a on a.equipo_id = e.id
group by e.id, ev.id;
