-- ════════════════════════════════════════════════════════════════════
-- Undefined · esquema de cuentas y eventos
--
--   perfiles ─── datos_personales (privado)
--   eventos (hackmethon · concurso · taller) ─┬─ fases
--                                              └─ equipos ─┬─ miembros (con asistencia → constancia)
--                                                          ├─ avances (fase completada + hora)
--                                                          └─ equipo_codigos (solo lo ven sus miembros)
--
-- Toda participación es un "equipo": en eventos individuales cada persona es un equipo de 1.
-- Así inscripción, asistencia, puntos y tablas funcionan igual para todos los tipos.
--
-- Calificación por evento:
--   fases_tiempo → más fases; empate: quién llegó antes a su última fase (desde el arranque)
--   puntos       → puntaje capturado por organizadores (mayor gana)
--   asistencia   → sin ranking; solo se registra quién asistió (talleres)
-- ════════════════════════════════════════════════════════════════════

create type public.tipo_evento    as enum ('hackmethon', 'concurso', 'taller');
create type public.modalidad      as enum ('equipos', 'individual');
create type public.calificacion   as enum ('fases_tiempo', 'puntos', 'asistencia');
create type public.estado_evento  as enum ('proxima', 'inscripciones', 'en_curso', 'finalizada');
create type public.genero         as enum ('hombre', 'mujer', 'otro', 'prefiero_no_decir');
create type public.ocupacion      as enum ('estudia', 'trabaja', 'ambos', 'ninguna');
create type public.periodo_escolar as enum ('semestre', 'cuatrimestre', 'trimestre');

-- ── Perfiles (públicos) ─────────────────────────────────────────────
create table public.perfiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  usuario     text not null unique check (usuario ~ '^[a-z0-9_-]{3,24}$'),
  nombre      text not null check (char_length(nombre) between 1 and 80),
  github      text check (github is null or github ~ '^[A-Za-z0-9-]{1,39}$'),
  ciudad      text check (ciudad is null or char_length(ciudad) <= 60),
  bio         text check (bio is null or char_length(bio) <= 280),
  -- Avatar 16×16: 256 caracteres hex (índices de la paleta de lib/avatar.ts; "0" = transparente).
  -- Postgres no admite {256} en regex (máx. 255): se valida longitud y caracteres por separado.
  avatar      text check (avatar is null or (char_length(avatar) = 256 and avatar ~ '^[0-9a-f]+$')),
  en_mundo    boolean not null default true,
  es_admin    boolean not null default false,
  creado_en   timestamptz not null default now()
);

create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'usuario', split_part(new.email, '@', 1)), '[^a-zA-Z0-9_-]', '', 'g'));
  u text;
begin
  if char_length(base) < 3 then base := base || 'hacker'; end if;
  base := left(base, 20);
  u := base;
  while exists (select 1 from public.perfiles where usuario = u) loop
    u := base || floor(random() * 1000)::int;
  end loop;
  insert into public.perfiles (id, usuario, nombre)
  values (new.id, u, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), u));
  return new;
end $$;
create trigger al_registrarse after insert on auth.users for each row execute function public.crear_perfil();

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select es_admin from public.perfiles where id = auth.uid()), false)
$$;

-- ── Datos personales (privados: la persona y organizadores) ─────────
create table public.datos_personales (
  perfil_id        uuid primary key references public.perfiles (id) on delete cascade,
  nombre_completo  text not null check (char_length(nombre_completo) between 3 and 120),
  nacimiento       date not null check (nacimiento between '1920-01-01' and current_date),
  curp             text not null unique check (curp ~ '^[A-Z][AEIOUX][A-Z]{2}[0-9]{6}[HMX][A-Z]{5}[A-Z0-9][0-9]$'),
  codigo_postal    text not null check (codigo_postal ~ '^[0-9]{5}$'),
  telefono         text not null check (telefono ~ '^[0-9]{10}$'),
  correo_contacto  text not null check (correo_contacto ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  genero           public.genero not null,
  ocupacion        public.ocupacion not null,
  escuela          text check (escuela is null or char_length(escuela) <= 160),
  periodo_tipo     public.periodo_escolar,
  periodo          int check (periodo is null or periodo between 1 and 20),
  carrera          text check (carrera is null or char_length(carrera) <= 160),
  privacidad_aceptada_en timestamptz not null default now(),
  actualizado_en   timestamptz not null default now(),
  check (ocupacion in ('estudia', 'ambos') or (escuela is null and periodo_tipo is null and periodo is null and carrera is null)),
  check ((periodo_tipo is null) = (periodo is null))
);

-- ── Eventos ─────────────────────────────────────────────────────────
create table public.eventos (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  tipo          public.tipo_evento not null,
  numero        int,                                   -- edición dentro de su tipo (HackMeThon 1, 2…)
  nombre        text not null check (char_length(nombre) between 2 and 120),
  descripcion   text,
  sede          text,
  imagen        text,                                  -- URL pública (Supabase Storage, bucket "eventos")
  inicia_en     timestamptz,
  termina_en    timestamptz,
  estado        public.estado_evento not null default 'proxima',
  modalidad     public.modalidad not null default 'equipos',
  calificacion  public.calificacion not null default 'fases_tiempo',
  equipo_min    int not null default 3,
  equipo_max    int not null default 5,
  cupo          int check (cupo is null or cupo > 0),  -- equipos (o personas si es individual)
  destacado     boolean not null default false,        -- aparece en el carrusel de inicio
  creado_en     timestamptz not null default now(),
  unique (tipo, numero),
  check (equipo_min >= 1 and equipo_max >= equipo_min)
);

create table public.fases (
  id          uuid primary key default gen_random_uuid(),
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  orden       int  not null,
  nombre      text not null,
  descripcion text,
  unique (evento_id, orden)
);

-- ── Participación ───────────────────────────────────────────────────
create table public.equipos (
  id          uuid primary key default gen_random_uuid(),
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  nombre      text not null check (char_length(nombre) between 2 and 40),
  proyecto    text check (proyecto is null or char_length(proyecto) <= 120),
  repo        text check (repo is null or repo ~ '^https?://'),
  puntos      numeric(10, 2),                        -- calificación "puntos"
  creado_en   timestamptz not null default now(),
  unique (evento_id, nombre)
);

create table public.equipo_codigos (
  equipo_id  uuid primary key references public.equipos (id) on delete cascade,
  codigo     text not null unique
);

create table public.miembros (
  id            uuid primary key default gen_random_uuid(),   -- también es el folio de la constancia
  equipo_id     uuid not null references public.equipos (id) on delete cascade,
  evento_id     uuid not null references public.eventos (id) on delete cascade,
  perfil_id     uuid references public.perfiles (id) on delete cascade,
  nombre        text,                                  -- integrantes sin cuenta (cargas históricas)
  capitan       boolean not null default false,
  unido_en      timestamptz not null default now(),
  asistio       boolean not null default false,
  asistencia_en timestamptz,
  check (perfil_id is not null or nombre is not null)
);
create unique index miembros_una_vez_por_evento on public.miembros (evento_id, perfil_id) where perfil_id is not null;
create index miembros_equipo on public.miembros (equipo_id);

create table public.avances (
  equipo_id      uuid not null references public.equipos (id) on delete cascade,
  fase_id        uuid not null references public.fases (id) on delete cascade,
  completada_en  timestamptz not null default now(),
  registrado_por uuid references public.perfiles (id) on delete set null,
  primary key (equipo_id, fase_id)
);

create function public.validar_avance() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select evento_id from public.fases where id = new.fase_id)
     <> (select evento_id from public.equipos where id = new.equipo_id) then
    raise exception 'La fase no pertenece al evento del equipo';
  end if;
  return new;
end $$;
create trigger avances_validar before insert or update on public.avances for each row execute function public.validar_avance();

-- Para inscribirse hay que tener los datos personales completos (excepto cargas de organizadores o con llave secreta).
create function public.validar_inscripcion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.perfil_id is not null
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.es_admin()
     and not exists (select 1 from public.datos_personales where perfil_id = new.perfil_id) then
    raise exception 'Completa tus datos personales en tu cuenta antes de inscribirte';
  end if;
  return new;
end $$;
create trigger miembros_requiere_datos before insert on public.miembros for each row execute function public.validar_inscripcion();

-- ── Tabla de posiciones (sirve para fases_tiempo y puntos) ──────────
create view public.tabla_posiciones with (security_invoker = true) as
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
  (select count(*) from public.miembros m where m.equipo_id = e.id)::int as integrantes,
  case ev.calificacion
    when 'fases_tiempo' then rank() over (partition by e.evento_id order by count(a.fase_id) desc, max(a.completada_en) asc nulls last)
    when 'puntos'       then rank() over (partition by e.evento_id order by e.puntos desc nulls last)
  end::int as posicion
from public.equipos e
join public.eventos ev on ev.id = e.evento_id
left join public.avances a on a.equipo_id = e.id
group by e.id, ev.id;

-- ── Acciones de participantes ───────────────────────────────────────
create function public.nuevo_codigo() returns text
language plpgsql set search_path = '' as $$
declare cod text;
begin
  loop
    cod := upper(substr(md5(random()::text), 1, 6));
    exit when not exists (select 1 from public.equipo_codigos where codigo = cod);
  end loop;
  return cod;
end $$;

create function public.revisar_inscripcion(p_evento uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ev public.eventos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into ev from public.eventos where id = p_evento;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  if ev.estado <> 'inscripciones' then raise exception 'Las inscripciones de este evento están cerradas'; end if;
  if exists (select 1 from public.miembros where evento_id = ev.id and perfil_id = auth.uid()) then
    raise exception 'Ya estás inscrito en este evento';
  end if;
end $$;

-- Equipos: crear (quien crea es capitán) …
create function public.crear_equipo(p_evento text, p_nombre text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos;
  eq uuid;
begin
  select * into ev from public.eventos where slug = p_evento for update;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  perform public.revisar_inscripcion(ev.id);
  if ev.modalidad <> 'equipos' then raise exception 'Este evento es individual'; end if;
  if ev.cupo is not null and (select count(*) from public.equipos where evento_id = ev.id) >= ev.cupo then
    raise exception 'Ya no hay lugares para más equipos';
  end if;
  if exists (select 1 from public.equipos where evento_id = ev.id and lower(nombre) = lower(trim(p_nombre))) then
    raise exception 'Ya existe un equipo con ese nombre';
  end if;
  insert into public.equipos (evento_id, nombre) values (ev.id, trim(p_nombre)) returning id into eq;
  insert into public.equipo_codigos (equipo_id, codigo) values (eq, public.nuevo_codigo());
  insert into public.miembros (equipo_id, evento_id, perfil_id, capitan) values (eq, ev.id, auth.uid(), true);
  return eq;
end $$;

-- … o unirse con código.
create function public.unirse_equipo(p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  eq public.equipos;
  ev public.eventos;
begin
  select e.* into eq from public.equipos e join public.equipo_codigos c on c.equipo_id = e.id
    where c.codigo = upper(trim(p_codigo)) for update of e;
  if eq.id is null then raise exception 'Código no válido'; end if;
  select * into ev from public.eventos where id = eq.evento_id;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  perform public.revisar_inscripcion(ev.id);
  if (select count(*) from public.miembros where equipo_id = eq.id) >= ev.equipo_max then
    raise exception 'El equipo ya está completo (máximo % integrantes)', ev.equipo_max;
  end if;
  insert into public.miembros (equipo_id, evento_id, perfil_id) values (eq.id, ev.id, auth.uid());
  return eq.id;
end $$;

-- Individual: cada persona es un "equipo" de 1 con su @usuario.
create function public.inscribirse(p_evento text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos;
  eq uuid;
  u text;
begin
  select * into ev from public.eventos where slug = p_evento for update;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  perform public.revisar_inscripcion(ev.id);
  if ev.modalidad <> 'individual' then raise exception 'Este evento es por equipos'; end if;
  if ev.cupo is not null and (select count(*) from public.equipos where evento_id = ev.id) >= ev.cupo then
    raise exception 'Cupo lleno';
  end if;
  select usuario into u from public.perfiles where id = auth.uid();
  insert into public.equipos (evento_id, nombre) values (ev.id, '@' || u) returning id into eq;
  insert into public.miembros (equipo_id, evento_id, perfil_id, capitan) values (eq, ev.id, auth.uid(), true);
  return eq;
end $$;

-- Salir del equipo o cancelar la inscripción individual.
create function public.salir_equipo(p_equipo uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos;
  era_capitan boolean;
begin
  select v.* into ev from public.eventos v join public.equipos e on e.evento_id = v.id where e.id = p_equipo;
  if ev.id is null then raise exception 'Equipo no encontrado'; end if;
  if ev.estado <> 'inscripciones' then raise exception 'Ya no se pueden hacer cambios'; end if;
  delete from public.miembros where equipo_id = p_equipo and perfil_id = auth.uid() returning capitan into era_capitan;
  if not found then raise exception 'No formas parte de este equipo'; end if;
  if not exists (select 1 from public.miembros where equipo_id = p_equipo) then
    delete from public.equipos where id = p_equipo;
  elsif era_capitan then
    update public.miembros set capitan = true
      where id = (select id from public.miembros where equipo_id = p_equipo order by unido_en limit 1);
  end if;
end $$;

-- Verificación pública de constancias: solo confirma nombre, evento y fecha.
create function public.verificar_constancia(p_folio uuid)
returns table (nombre text, evento text, tipo public.tipo_evento, fecha timestamptz)
language sql stable security definer set search_path = '' as $$
  select coalesce(d.nombre_completo, p.nombre, m.nombre), v.nombre, v.tipo, coalesce(v.inicia_en, m.asistencia_en)
  from public.miembros m
  join public.eventos v on v.id = m.evento_id
  left join public.perfiles p on p.id = m.perfil_id
  left join public.datos_personales d on d.perfil_id = m.perfil_id
  where m.id = p_folio and m.asistio
$$;

-- ── Seguridad (RLS) ─────────────────────────────────────────────────
alter table public.perfiles         enable row level security;
alter table public.datos_personales enable row level security;
alter table public.eventos          enable row level security;
alter table public.fases            enable row level security;
alter table public.equipos          enable row level security;
alter table public.equipo_codigos   enable row level security;
alter table public.miembros         enable row level security;
alter table public.avances          enable row level security;

create policy "lectura pública" on public.perfiles  for select using (true);
create policy "lectura pública" on public.eventos   for select using (true);
create policy "lectura pública" on public.fases     for select using (true);
create policy "lectura pública" on public.equipos   for select using (true);
create policy "lectura pública" on public.miembros  for select using (true);
create policy "lectura pública" on public.avances   for select using (true);

create policy "integrantes ven su código" on public.equipo_codigos for select using (
  public.es_admin() or exists (select 1 from public.miembros m where m.equipo_id = equipo_codigos.equipo_id and m.perfil_id = auth.uid())
);

create policy "editar mi perfil" on public.perfiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.perfiles from anon, authenticated;
grant update (usuario, nombre, github, ciudad, bio, avatar, en_mundo) on public.perfiles to authenticated;

create policy "veo mis datos" on public.datos_personales for select using (perfil_id = auth.uid() or public.es_admin());
create policy "registro mis datos" on public.datos_personales for insert with check (perfil_id = auth.uid());
create policy "actualizo mis datos" on public.datos_personales for update using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());
revoke all on public.datos_personales from anon;

create policy "integrantes editan su equipo" on public.equipos for update using (
  public.es_admin() or exists (select 1 from public.miembros m where m.equipo_id = equipos.id and m.perfil_id = auth.uid())
);
revoke update on public.equipos from anon, authenticated;
grant update (nombre, proyecto, repo) on public.equipos to authenticated;
-- Solo organizadores capturan puntos (las funciones de admin usan su sesión: se valida en la política de abajo).
create function public.solo_admin_puntos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.puntos is distinct from old.puntos and not public.es_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Solo organizadores pueden capturar puntos';
  end if;
  return new;
end $$;
create trigger equipos_puntos before update on public.equipos for each row execute function public.solo_admin_puntos();
grant update (puntos) on public.equipos to authenticated;

create policy "admin" on public.eventos  for all using (public.es_admin()) with check (public.es_admin());
create policy "admin" on public.fases    for all using (public.es_admin()) with check (public.es_admin());
create policy "admin" on public.miembros for all using (public.es_admin()) with check (public.es_admin());
create policy "admin" on public.avances  for all using (public.es_admin()) with check (public.es_admin());
create policy "admin borra equipos" on public.equipos for delete using (public.es_admin());
create policy "admin crea equipos"  on public.equipos for insert with check (public.es_admin());

revoke execute on function public.crear_equipo, public.unirse_equipo, public.inscribirse, public.salir_equipo, public.revisar_inscripcion, public.nuevo_codigo from anon, public;
grant execute on function public.crear_equipo, public.unirse_equipo, public.inscribirse, public.salir_equipo to authenticated;
grant execute on function public.verificar_constancia to anon, authenticated;

-- ── Imágenes de eventos (Storage) ───────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eventos', 'eventos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "organizadores suben imágenes de eventos" on storage.objects for insert to authenticated
  with check (bucket_id = 'eventos' and public.es_admin());
create policy "organizadores cambian imágenes de eventos" on storage.objects for update to authenticated
  using (bucket_id = 'eventos' and public.es_admin());
create policy "organizadores borran imágenes de eventos" on storage.objects for delete to authenticated
  using (bucket_id = 'eventos' and public.es_admin());
