-- ════════════════════════════════════════════════════════════════════
-- Comunidad
--   · Busco equipo: quien está inscrito sin equipo puede mostrarse en /comunidad con una nota.
--   · Retos de la semana: acertijos con respuesta, puntos para el ranking global.
--   Las insignias, la actividad reciente y la imagen para compartir se calculan con datos que ya existen.
-- ════════════════════════════════════════════════════════════════════

-- ── Busco equipo ────────────────────────────────────────────────────
alter table public.sin_equipo add column visible boolean not null default false;
alter table public.sin_equipo add column nota text check (nota is null or char_length(nota) <= 160);

-- Muestra u oculta a quien llama en el tablero "Busco equipo" de un evento, con una nota opcional.
create function public.mostrarme_buscando(p_evento text, p_visible boolean, p_nota text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  update public.sin_equipo s
     set visible = coalesce(p_visible, false), nota = nullif(left(btrim(coalesce(p_nota, '')), 160), '')
    from public.eventos e
   where e.id = s.evento_id and e.slug = p_evento and s.perfil_id = auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Primero inscríbete al evento'; end if;
end $$;

-- Quienes se mostraron buscando equipo en un evento con inscripciones abiertas (al unirse a uno desaparecen solas).
create function public.buscan_equipo(p_evento text)
returns table (usuario text, nombre text, avatar text, intereses text[], nota text, desde timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.usuario, p.nombre, p.avatar, p.intereses, s.nota, s.creado_en
    from public.sin_equipo s
    join public.eventos e on e.id = s.evento_id
    join public.perfiles p on p.id = s.perfil_id
   where e.slug = p_evento and s.visible and e.estado in ('inscripciones', 'en_curso')
   order by s.creado_en
$$;

revoke execute on function public.mostrarme_buscando(text, boolean, text) from public, anon;
grant execute on function public.mostrarme_buscando(text, boolean, text) to authenticated;
revoke execute on function public.buscan_equipo(text) from public;
grant execute on function public.buscan_equipo(text) to anon, authenticated;

-- ── Retos de la semana ──────────────────────────────────────────────
-- Las respuestas solo las ven los organizadores: el público lee los retos con retos_publicos().
create table public.retos (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null check (char_length(titulo) between 3 and 80),
  enunciado   text not null check (char_length(enunciado) between 10 and 4000),
  pista       text check (pista is null or char_length(pista) <= 400),
  explicacion text check (explicacion is null or char_length(explicacion) <= 4000), -- se publica al cerrar
  respuestas  text[] not null check (array_length(respuestas, 1) between 1 and 10),  -- respuestas aceptadas
  puntos      smallint not null default 1 check (puntos between 1 and 5),
  abre_en     timestamptz not null default now(),
  cierra_en   timestamptz not null,
  creado_en   timestamptz not null default now(),
  check (cierra_en > abre_en)
);
alter table public.retos enable row level security;
create policy "admin" on public.retos for all using (public.es_admin()) with check (public.es_admin());

create table public.reto_resueltos (
  reto_id     uuid not null references public.retos (id) on delete cascade,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  puntos      smallint not null,
  resuelto_en timestamptz not null default now(),
  primary key (reto_id, perfil_id)
);
alter table public.reto_resueltos enable row level security;
create policy "lectura pública" on public.reto_resueltos for select using (true);
create policy "admin" on public.reto_resueltos for delete using (public.es_admin());

-- Intentos por persona y reto, para limitar a 10 por hora.
create table public.reto_intentos (
  reto_id   uuid not null references public.retos (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  n         int not null default 0,
  ventana   timestamptz not null default now(),
  primary key (reto_id, perfil_id)
);
alter table public.reto_intentos enable row level security;

-- Sin mayúsculas, acentos ni espacios de más: "  Programación " = "programacion".
create function public.normalizar_respuesta(t text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(btrim(coalesce(t, ''))), 'áéíóúüñ', 'aeiouun'), '\s+', ' ', 'g')
$$;

-- Retos ya abiertos, el más reciente primero. La explicación aparece cuando el reto cierra.
create function public.retos_publicos()
returns table (id uuid, titulo text, enunciado text, pista text, explicacion text, puntos smallint, abre_en timestamptz, cierra_en timestamptz, resueltos bigint)
language sql stable security definer set search_path = '' as $$
  select r.id, r.titulo, r.enunciado, r.pista,
         case when r.cierra_en <= now() then r.explicacion end,
         r.puntos, r.abre_en, r.cierra_en,
         (select count(*) from public.reto_resueltos x where x.reto_id = r.id)
    from public.retos r
   where r.abre_en <= now()
   order by r.abre_en desc
$$;

-- Responde un reto: true si es correcta (y queda resuelto), false si no. Máximo 10 intentos por hora.
create function public.responder_reto(p_reto uuid, p_respuesta text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.retos; i public.reto_intentos;
begin
  if auth.uid() is null then raise exception 'Entra a tu cuenta para responder.'; end if;
  select * into r from public.retos where id = p_reto;
  if r.id is null or r.abre_en > now() then raise exception 'Ese reto no existe.'; end if;
  if r.cierra_en <= now() then raise exception 'Este reto ya cerró.'; end if;
  if exists (select 1 from public.reto_resueltos where reto_id = r.id and perfil_id = auth.uid()) then return true; end if;
  if char_length(coalesce(p_respuesta, '')) not between 1 and 200 then raise exception 'Escribe tu respuesta.'; end if;

  insert into public.reto_intentos (reto_id, perfil_id) values (r.id, auth.uid()) on conflict do nothing;
  select * into i from public.reto_intentos where reto_id = r.id and perfil_id = auth.uid() for update;
  if i.ventana < now() - interval '1 hour' then i.n := 0; i.ventana := now(); end if;
  if i.n >= 10 then raise exception 'Llevas 10 intentos en una hora. Descansa un poco y vuelve a intentarlo.'; end if;
  update public.reto_intentos set n = i.n + 1, ventana = i.ventana where reto_id = r.id and perfil_id = auth.uid();

  if public.normalizar_respuesta(p_respuesta) in (select public.normalizar_respuesta(x) from unnest(r.respuestas) x) then
    insert into public.reto_resueltos (reto_id, perfil_id, puntos) values (r.id, auth.uid(), r.puntos);
    return true;
  end if;
  return false;
end $$;

revoke all on public.retos, public.reto_intentos from anon;
revoke all on public.reto_resueltos from anon;
grant select on public.reto_resueltos to anon, authenticated;
revoke execute on function public.retos_publicos() from public;
grant execute on function public.retos_publicos() to anon, authenticated;
revoke execute on function public.responder_reto(uuid, text) from public, anon;
grant execute on function public.responder_reto(uuid, text) to authenticated;

-- Primer reto, para que la sección no arranque vacía (se edita o borra en /admin/retos).
insert into public.retos (titulo, enunciado, pista, explicacion, respuestas, puntos, abre_en, cierra_en) values (
  'Señal de la Fosa 09',
  'El radar del submarino capta una señal que se repite en este orden: 2, 3, 5, 9, 17… ¿Cuál es el siguiente número de la secuencia?',
  'Fíjate en cuánto cambia de un número al siguiente.',
  'De un número al siguiente se suma 1, 2, 4 y 8: cada salto es el doble del anterior. El que sigue es +16, así que 17 + 16 = 33.',
  array['33', 'treinta y tres'],
  1,
  now(),
  '2026-12-19 23:59:00-06'
);
