-- ════════════════════════════════════════════════════════════════════
-- Contenido editorial por evento, responsiva, menores de edad y "no tengo equipo"
-- ════════════════════════════════════════════════════════════════════

-- Contenido rico de cada evento (historia, roles, protocolo, preguntas…). Forma en lib/contenido-evento.ts.
alter table public.eventos add column contenido jsonb;
alter table public.fases add column tema text;

-- Menores de edad: su madre, padre o tutor autoriza la participación.
alter table public.datos_personales add column tutor_autoriza boolean not null default false;

-- Responsiva: cuándo la aceptó cada participante.
alter table public.miembros add column responsiva_en timestamptz;

-- Personas inscritas sin equipo: los organizadores las acomodan en uno.
create table public.sin_equipo (
  evento_id  uuid not null references public.eventos (id) on delete cascade,
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  creado_en  timestamptz not null default now(),
  responsiva_en timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
alter table public.sin_equipo enable row level security;
create policy "veo mi solicitud" on public.sin_equipo for select using (perfil_id = auth.uid() or public.es_admin());
create policy "admin" on public.sin_equipo for all using (public.es_admin()) with check (public.es_admin());

-- Las funciones de inscripción ahora piden aceptar la responsiva.
drop function public.crear_equipo(text, text);
drop function public.unirse_equipo(text);
drop function public.inscribirse(text);

create or replace function public.revisar_inscripcion(p_evento uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ev public.eventos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into ev from public.eventos where id = p_evento;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  if ev.estado <> 'inscripciones' then raise exception 'Las inscripciones de este evento están cerradas'; end if;
  if exists (select 1 from public.miembros where evento_id = ev.id and perfil_id = auth.uid())
     or exists (select 1 from public.sin_equipo where evento_id = ev.id and perfil_id = auth.uid()) then
    raise exception 'Ya estás inscrito en este evento';
  end if;
  -- Menores: hace falta la autorización de madre, padre o tutor.
  if exists (select 1 from public.datos_personales d where d.perfil_id = auth.uid()
             and d.nacimiento > (current_date - interval '18 years') and not d.tutor_autoriza) then
    raise exception 'Eres menor de edad: confirma en tus datos que tu madre, padre o tutor autoriza tu participación';
  end if;
end $$;

create function public.crear_equipo(p_evento text, p_nombre text, p_responsiva boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ev public.eventos; eq uuid;
begin
  if not p_responsiva then raise exception 'Acepta la responsiva para inscribirte'; end if;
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
  insert into public.miembros (equipo_id, evento_id, perfil_id, capitan, responsiva_en) values (eq, ev.id, auth.uid(), true, now());
  return eq;
end $$;

create function public.unirse_equipo(p_codigo text, p_responsiva boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare eq public.equipos; ev public.eventos;
begin
  if not p_responsiva then raise exception 'Acepta la responsiva para inscribirte'; end if;
  select e.* into eq from public.equipos e join public.equipo_codigos c on c.equipo_id = e.id
    where c.codigo = upper(trim(p_codigo)) for update of e;
  if eq.id is null then raise exception 'Código no válido'; end if;
  select * into ev from public.eventos where id = eq.evento_id;
  perform public.revisar_inscripcion(ev.id);
  if (select count(*) from public.miembros where equipo_id = eq.id) >= ev.equipo_max then
    raise exception 'El equipo ya está completo (máximo % integrantes)', ev.equipo_max;
  end if;
  insert into public.miembros (equipo_id, evento_id, perfil_id, responsiva_en) values (eq.id, ev.id, auth.uid(), now());
  return eq.id;
end $$;

create function public.inscribirse(p_evento text, p_responsiva boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ev public.eventos; eq uuid; u text;
begin
  if not p_responsiva then raise exception 'Acepta la responsiva para inscribirte'; end if;
  select * into ev from public.eventos where slug = p_evento for update;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  perform public.revisar_inscripcion(ev.id);
  if ev.modalidad <> 'individual' then raise exception 'Este evento es por equipos'; end if;
  if ev.cupo is not null and (select count(*) from public.equipos where evento_id = ev.id) >= ev.cupo then
    raise exception 'Cupo lleno';
  end if;
  select usuario into u from public.perfiles where id = auth.uid();
  insert into public.equipos (evento_id, nombre) values (ev.id, '@' || u) returning id into eq;
  insert into public.miembros (equipo_id, evento_id, perfil_id, capitan, responsiva_en) values (eq, ev.id, auth.uid(), true, now());
  return eq;
end $$;

-- "No tengo equipo, agrégame a uno"
create function public.buscar_equipo(p_evento text, p_responsiva boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare ev public.eventos;
begin
  if not p_responsiva then raise exception 'Acepta la responsiva para inscribirte'; end if;
  select * into ev from public.eventos where slug = p_evento;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  perform public.revisar_inscripcion(ev.id);
  if ev.modalidad <> 'equipos' then raise exception 'Este evento es individual'; end if;
  if not exists (select 1 from public.datos_personales where perfil_id = auth.uid()) then
    raise exception 'Completa tus datos personales en tu cuenta antes de inscribirte';
  end if;
  insert into public.sin_equipo (evento_id, perfil_id) values (ev.id, auth.uid());
end $$;

create function public.cancelar_sin_equipo(p_evento text)
returns void language sql security definer set search_path = '' as $$
  delete from public.sin_equipo s using public.eventos e
  where s.evento_id = e.id and e.slug = p_evento and e.estado = 'inscripciones' and s.perfil_id = auth.uid();
$$;

-- Organizadores: pasar a alguien de la lista a un equipo.
create function public.asignar_equipo(p_evento uuid, p_perfil uuid, p_equipo uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare r timestamptz;
begin
  if not public.es_admin() then raise exception 'Solo organizadores'; end if;
  if (select evento_id from public.equipos where id = p_equipo) <> p_evento then raise exception 'El equipo no es de este evento'; end if;
  delete from public.sin_equipo where evento_id = p_evento and perfil_id = p_perfil returning responsiva_en into r;
  if r is null then raise exception 'Esa persona ya no está en la lista'; end if;
  insert into public.miembros (equipo_id, evento_id, perfil_id, responsiva_en) values (p_equipo, p_evento, p_perfil, r);
end $$;

revoke execute on function public.crear_equipo, public.unirse_equipo, public.inscribirse, public.buscar_equipo, public.cancelar_sin_equipo, public.asignar_equipo from anon, public;
grant execute on function public.crear_equipo, public.unirse_equipo, public.inscribirse, public.buscar_equipo, public.cancelar_sin_equipo, public.asignar_equipo to authenticated;

-- Un equipo que se queda sin integrantes (p. ej. porque se borraron sus cuentas) se borra solo.
create function public.limpiar_equipo_vacio() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.equipos e where e.id = old.equipo_id and not exists (select 1 from public.miembros m where m.equipo_id = e.id);
  return null;
end $$;
create trigger miembros_limpiar_equipo after delete on public.miembros for each row execute function public.limpiar_equipo_vacio();
