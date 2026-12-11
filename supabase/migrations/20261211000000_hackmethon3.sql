-- ════════════════════════════════════════════════════════════════════
-- HackMeThon 3 · Below Surface
--   · La edición (equipos de exactamente 3; fecha, sede y cupo se capturan en /admin).
--   · Nuevo flujo de inscripción:
--       1. Cada persona se inscribe sola al evento (queda en public.sin_equipo).
--       2. Desde la lista de equipos elige uno y escribe su clave para unirse,
--          o funda un equipo nuevo (queda de capitán y recibe la clave para compartirla).
--       3. Si sale de su equipo, sigue inscrita y vuelve a la lista.
--   Las funciones viejas (crear_equipo, unirse_equipo, buscar_equipo…) siguen igual para los demás eventos.
-- ════════════════════════════════════════════════════════════════════

insert into public.eventos (slug, tipo, numero, nombre, descripcion, estado, modalidad, calificacion, equipo_min, equipo_max, contenido)
values (
  'hackmethon-3', 'hackmethon', 3, 'HackMeThon 3: Below Surface',
  'Expedición Fosa 09: un juego cooperativo de submarinos abisales para equipos de 3. Se juega en red, una laptop por persona.',
  'proxima', 'equipos', 'fases_tiempo', 3, 3,
  $json${
    "subtitulo": "Expedición Fosa 09 · Equipos de 3 tripulantes",
    "lema": "Below Surface",
    "intro": "Cada equipo tripula su propio submarino y desciende a la Fosa 09. Navegan guiados por el radar, fondean junto a los ecos dorados y salen en traje de buzo a recuperar los cinco tesoros del fondo, mientras los demás submarinos intentan sabotearlos.",
    "datos": [["Cuándo", "Semana de la Chihuahua Tech Week 2027"], ["Equipos", "3 tripulantes, ni más ni menos"]],
    "registro": {
      "texto": "Te inscribes de forma individual con tu cuenta de Undefined. Después eliges tu equipo de la lista y escribes la clave que te compartió su capitán, o fundas un equipo nuevo y compartes tu clave con tus dos compañeros.",
      "responsiva": [
        "Llevar mi propia laptop el día del evento: es obligatoria una por persona.",
        "Jugar desde Google Chrome o Mozilla Firefox actualizados.",
        "Formar parte de un equipo de exactamente 3 personas.",
        "Seguir las reglas del evento y las indicaciones del equipo organizador.",
        "Tratar con respeto a participantes, mentores, staff y a la sede. El acoso o la discriminación son motivo de salida inmediata.",
        "Usar la red y las herramientas del evento solo para jugar: nada de atacar, escanear ni entrar a sistemas ajenos."
      ],
      "fotos": "Acepto que durante el evento se tomen fotos, video y audio en los que puedo aparecer, y que se usen para difundir el evento y en sus reportes."
    }
  }$json$::jsonb
)
on conflict (slug) do nothing;

-- Funda un equipo: solo quien ya está inscrito (en la lista sin equipo). Queda de capitán.
create function public.fundar_equipo(p_evento text, p_nombre text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ev public.eventos; eq uuid; r timestamptz; nom text := trim(p_nombre);
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into ev from public.eventos where slug = p_evento for update;
  if ev.id is null then raise exception 'Evento no encontrado'; end if;
  if ev.estado <> 'inscripciones' then raise exception 'Las inscripciones de este evento están cerradas'; end if;
  if ev.modalidad <> 'equipos' then raise exception 'Este evento es individual'; end if;
  if char_length(nom) not between 2 and 40 then raise exception 'El nombre del equipo debe tener entre 2 y 40 caracteres'; end if;
  if ev.cupo is not null and (select count(*) from public.equipos where evento_id = ev.id) >= ev.cupo then
    raise exception 'Ya no hay lugares para más equipos';
  end if;
  if exists (select 1 from public.equipos where evento_id = ev.id and lower(nombre) = lower(nom)) then
    raise exception 'Ya existe un equipo con ese nombre';
  end if;
  delete from public.sin_equipo where evento_id = ev.id and perfil_id = auth.uid() returning responsiva_en into r;
  if r is null then
    if exists (select 1 from public.miembros where evento_id = ev.id and perfil_id = auth.uid()) then
      raise exception 'Ya formas parte de un equipo en este evento';
    end if;
    raise exception 'Primero inscríbete al evento';
  end if;
  insert into public.equipos (evento_id, nombre) values (ev.id, nom) returning id into eq;
  insert into public.equipo_codigos (equipo_id, codigo) values (eq, public.nuevo_codigo());
  insert into public.miembros (equipo_id, evento_id, perfil_id, capitan, responsiva_en) values (eq, ev.id, auth.uid(), true, r);
  return eq;
end $$;

-- Se une al equipo que eligió de la lista, con la clave que le compartió su capitán.
create function public.unirse_por_lista(p_equipo uuid, p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare eq public.equipos; ev public.eventos; r timestamptz;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into eq from public.equipos where id = p_equipo for update;
  if eq.id is null then raise exception 'Ese equipo ya no existe'; end if;
  select * into ev from public.eventos where id = eq.evento_id;
  if ev.estado <> 'inscripciones' then raise exception 'Las inscripciones de este evento están cerradas'; end if;
  if not exists (select 1 from public.equipo_codigos where equipo_id = eq.id and codigo = upper(trim(coalesce(p_codigo, '')))) then
    raise exception 'La clave no coincide con la de este equipo';
  end if;
  if (select count(*) from public.miembros where equipo_id = eq.id) >= ev.equipo_max then
    raise exception 'El equipo ya está completo (máximo % integrantes)', ev.equipo_max;
  end if;
  delete from public.sin_equipo where evento_id = ev.id and perfil_id = auth.uid() returning responsiva_en into r;
  if r is null then
    if exists (select 1 from public.miembros where evento_id = ev.id and perfil_id = auth.uid()) then
      raise exception 'Ya formas parte de un equipo en este evento';
    end if;
    raise exception 'Primero inscríbete al evento';
  end if;
  insert into public.miembros (equipo_id, evento_id, perfil_id, responsiva_en) values (eq.id, ev.id, auth.uid(), r);
  return eq.id;
end $$;

-- Sale de su equipo pero sigue inscrita: vuelve a la lista para elegir otro.
-- (Si era capitán, la capitanía pasa a quien llegó después; si el equipo queda vacío, se borra.)
create function public.dejar_equipo(p_equipo uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare ev public.eventos; m public.miembros;
begin
  select v.* into ev from public.eventos v join public.equipos e on e.evento_id = v.id where e.id = p_equipo;
  if ev.id is null then raise exception 'Equipo no encontrado'; end if;
  if ev.estado <> 'inscripciones' then raise exception 'Ya no se pueden hacer cambios'; end if;
  delete from public.miembros where equipo_id = p_equipo and perfil_id = auth.uid() returning * into m;
  if m.id is null then raise exception 'No formas parte de este equipo'; end if;
  insert into public.sin_equipo (evento_id, perfil_id, responsiva_en) values (ev.id, auth.uid(), coalesce(m.responsiva_en, now()))
    on conflict do nothing;
  if exists (select 1 from public.miembros where equipo_id = p_equipo) and m.capitan then
    update public.miembros set capitan = true
      where id = (select id from public.miembros where equipo_id = p_equipo order by unido_en limit 1);
  end if;
end $$;

revoke execute on function public.fundar_equipo, public.unirse_por_lista, public.dejar_equipo from anon, public;
grant execute on function public.fundar_equipo, public.unirse_por_lista, public.dejar_equipo to authenticated;
