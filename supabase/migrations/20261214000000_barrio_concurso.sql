-- ════════════════════════════════════════════════════════════════════
-- El Barrio crece y tiene concurso
--   · 48 parcelas (antes 18): las 18 originales no se mueven (ver PARCELAS en lib/mundo3d/mapa.ts).
--   · Casitas v4: jardín libre (objetos), mural de pixel art 16×16, suelo del jardín y Navidad (luces, corona, nieve).
--     Rangos iguales a RANGOS / BOOLEANOS / ADORNOS / HUECOS en lib/mundo3d/casa.ts.
--   · Concurso de la casa más bonita: construcción → votación → resultados. Al terminar la construcción se
--     congela una copia de cada casita (lo que se vota no cambia aunque la sigan editando).
-- ════════════════════════════════════════════════════════════════════

-- ── Parcelas y tamaño del diseño ───────────────────────────────────
alter table public.casas drop constraint casas_parcela_check;
alter table public.casas add constraint casas_parcela_check check (parcela >= 0 and parcela < 48); -- 48 = PARCELAS.length
alter table public.casas drop constraint casas_diseno_check;
alter table public.casas add constraint casas_diseno_check check (pg_column_size(diseno) < 4096); -- el mural ocupa 256 caracteres

-- Diseños de antes: la planta (jardin 1–9) y la decoración (1–9) pasan a ser adornos del jardín libre.
update public.casas set diseno = (diseno - 'jardin' - 'decoracion') || jsonb_build_object('objetos',
  coalesce((select jsonb_agg(o) from (
    select jsonb_build_array((diseno->>'jardin')::int - 1, 3, 4) o where (diseno->>'jardin')::int between 1 and 9
    union all
    select jsonb_build_array((diseno->>'decoracion')::int + 8, 5, 4) where (diseno->>'decoracion')::int between 1 and 9
  ) x), '[]'::jsonb))
where not diseno ? 'objetos';

-- Adornos del jardín: [qué, columna, fila], hasta 10, en huecos válidos y distintos.
create function public.casa_objetos(p jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare o jsonb; k int; c int; f int; vistos text[] := '{}';
begin
  if p is null or p = 'null'::jsonb then return '[]'::jsonb; end if;
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 10 then raise exception 'Diseño no válido (objetos).'; end if;
  for o in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(o) <> 'array' or jsonb_array_length(o) <> 3
       or jsonb_typeof(o->0) <> 'number' or jsonb_typeof(o->1) <> 'number' or jsonb_typeof(o->2) <> 'number' then
      raise exception 'Diseño no válido (objetos).';
    end if;
    k := (o->>0)::int; c := (o->>1)::int; f := (o->>2)::int;
    if (o->>0)::numeric <> k or (o->>1)::numeric <> c or (o->>2)::numeric <> f or k < 0 or k > 27 -- 28 = ADORNOS.length
       or not ((f between 0 and 3 and c between 4 and 5) or (f between 4 and 5 and c between 0 and 5 and not (c = 0 and f = 5)))
       or (c || ',' || f) = any (vistos) then
      raise exception 'Diseño no válido (objetos).';
    end if;
    vistos := vistos || (c || ',' || f);
  end loop;
  return p;
end $$;

-- ── Concursos ──────────────────────────────────────────────────────
create table public.concursos (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  nombre             text not null check (char_length(nombre) between 3 and 80),
  descripcion        text check (descripcion is null or char_length(descripcion) <= 1000),
  -- Categorías (ver CATEGORIAS en lib/barrio.ts). "jurado" solo la votan organizadores.
  categorias         text[] not null check (array_length(categorias, 1) between 1 and 6
                       and categorias <@ array['bonita', 'original', 'acogedora', 'jardin', 'navidena', 'jurado']),
  construccion_hasta timestamptz not null,
  votacion_hasta     timestamptz not null,
  congelado_en       timestamptz, -- cuándo se copiaron las casitas
  creado_en          timestamptz not null default now(),
  check (votacion_hasta > construccion_hasta)
);
alter table public.concursos enable row level security;
create policy "lectura pública" on public.concursos for select using (true);
create policy "admin" on public.concursos for all using (public.es_admin()) with check (public.es_admin());
grant select on public.concursos to anon, authenticated;

-- Copia de cada casita al cerrar la construcción: es lo que se vota.
create table public.concurso_casas (
  concurso_id uuid not null references public.concursos (id) on delete cascade,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  parcela     smallint not null,
  diseno      jsonb not null,
  primary key (concurso_id, perfil_id)
);
alter table public.concurso_casas enable row level security;
create policy "lectura pública" on public.concurso_casas for select using (true);
grant select on public.concurso_casas to anon, authenticated;

-- Un voto por persona y categoría (se puede cambiar mientras la votación siga abierta).
create table public.concurso_votos (
  concurso_id uuid not null,
  categoria   text not null,
  votante     uuid not null references public.perfiles (id) on delete cascade,
  perfil_id   uuid not null,
  creado_en   timestamptz not null default now(),
  primary key (concurso_id, categoria, votante),
  foreign key (concurso_id, perfil_id) references public.concurso_casas (concurso_id, perfil_id) on delete cascade
);
create index concurso_votos_casa on public.concurso_votos (concurso_id, perfil_id);
alter table public.concurso_votos enable row level security;
create policy "mis votos" on public.concurso_votos for select using (votante = auth.uid() or public.es_admin());
grant select on public.concurso_votos to authenticated;

-- Congela los concursos cuya construcción ya terminó y no se han copiado. Se llama antes de guardar o quitar una
-- casita y al abrir la galería, así la copia es exactamente lo que había al cerrar la construcción.
create function public.congelar_concursos() returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  for c in select id from public.concursos where congelado_en is null and construccion_hasta <= now() for update skip locked loop
    insert into public.concurso_casas (concurso_id, perfil_id, parcela, diseno)
      select c.id, perfil_id, parcela, diseno from public.casas on conflict do nothing;
    update public.concursos set congelado_en = now() where id = c.id;
  end loop;
end $$;
revoke execute on function public.congelar_concursos() from public;
grant execute on function public.congelar_concursos() to anon, authenticated;

-- Vota por una casita en una categoría (reemplaza tu voto anterior en esa categoría).
create function public.votar_casa(p_concurso uuid, p_categoria text, p_casa text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.concursos; v_casa uuid;
begin
  if auth.uid() is null then raise exception 'Entra a tu cuenta para votar.'; end if;
  perform public.congelar_concursos();
  select * into c from public.concursos where id = p_concurso;
  if c.id is null then raise exception 'Ese concurso no existe.'; end if;
  if now() < c.construccion_hasta then raise exception 'La votación todavía no empieza.'; end if;
  if now() >= c.votacion_hasta then raise exception 'La votación ya cerró.'; end if;
  if not p_categoria = any (c.categorias) then raise exception 'Esa categoría no está en este concurso.'; end if;
  if p_categoria = 'jurado' and not public.es_admin() then raise exception 'Esa categoría la vota el jurado.'; end if;
  select cc.perfil_id into v_casa from public.concurso_casas cc join public.perfiles p on p.id = cc.perfil_id
   where cc.concurso_id = c.id and p.usuario = p_casa;
  if v_casa is null then raise exception 'Esa casita no participa en este concurso.'; end if;
  if v_casa = auth.uid() then raise exception 'No puedes votar por tu propia casita.'; end if;
  insert into public.concurso_votos (concurso_id, categoria, votante, perfil_id) values (c.id, p_categoria, auth.uid(), v_casa)
  on conflict (concurso_id, categoria, votante) do update set perfil_id = excluded.perfil_id, creado_en = now();
end $$;
revoke execute on function public.votar_casa(uuid, text, text) from public, anon;
grant execute on function public.votar_casa(uuid, text, text) to authenticated;

create function public.quitar_voto(p_concurso uuid, p_categoria text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.concursos where id = p_concurso and now() < votacion_hasta) then raise exception 'La votación ya cerró.'; end if;
  delete from public.concurso_votos where concurso_id = p_concurso and categoria = p_categoria and votante = auth.uid();
end $$;
revoke execute on function public.quitar_voto(uuid, text) from public, anon;
grant execute on function public.quitar_voto(uuid, text) to authenticated;

-- Resultados por categoría: se publican al cerrar la votación (los organizadores los ven antes).
-- Solo aparecen casitas con al menos un voto; los empates comparten lugar.
create function public.resultados_concurso(p_concurso uuid)
returns table (categoria text, usuario text, nombre text, avatar text, votos bigint, lugar bigint)
language sql stable security definer set search_path = '' as $$
  select x.categoria, p.usuario, p.nombre, p.avatar, x.votos, rank() over (partition by x.categoria order by x.votos desc)
    from (select v.categoria, v.perfil_id, count(*) votos from public.concurso_votos v where v.concurso_id = p_concurso group by 1, 2) x
    join public.perfiles p on p.id = x.perfil_id
    join public.concursos c on c.id = p_concurso
   where now() >= c.votacion_hasta or public.es_admin()
   order by x.categoria, 6, p.usuario
$$;
grant execute on function public.resultados_concurso(uuid) to anon, authenticated;

-- Podios (1.º a 3.º) de todos los concursos ya cerrados: para insignias, puntos y el trofeo del 3D World.
create function public.podios_barrio()
returns table (concurso_id uuid, categoria text, perfil_id uuid, lugar bigint)
language sql stable security definer set search_path = '' as $$
  select * from (
    select x.concurso_id, x.categoria, x.perfil_id, rank() over (partition by x.concurso_id, x.categoria order by x.votos desc) lugar
      from (select v.concurso_id, v.categoria, v.perfil_id, count(*) votos from public.concurso_votos v
              join public.concursos c on c.id = v.concurso_id and now() >= c.votacion_hasta group by 1, 2, 3) x
  ) r where r.lugar <= 3
$$;
grant execute on function public.podios_barrio() to anon, authenticated;

-- Cuántos votos lleva cada categoría (sin decir para quién): para animar a votar sin influir.
create function public.participacion_concurso(p_concurso uuid) returns table (categoria text, votos bigint)
language sql stable security definer set search_path = '' as $$
  select categoria, count(*) from public.concurso_votos where concurso_id = p_concurso group by 1
$$;
grant execute on function public.participacion_concurso(uuid) to anon, authenticated;

-- ── guardar_casa / quitar_casa ─────────────────────────────────────
create or replace function public.guardar_casa(p_diseno jsonb) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_parcela smallint; v jsonb; v_mural jsonb;
  ent constant jsonb := '{"puertaEstilo":0,"paredBaja":20,"neonColor":1,"cercaEstilo":0,"muralLugar":0,"suelo":0}';
  bol constant jsonb := '{"persianas":false,"macetas":false,"enredadera":false,"chimenea":false,"placa":true,"porche":false,"cerca":false,
    "paneles":false,"antena":false,"bandera":false,"guirnalda":false,"lucesNavidad":false,"corona":false,"nieve":false}';
  d jsonb;
begin
  if v_uid is null then raise exception 'Entra a tu cuenta para construir tu casita.'; end if;
  perform public.congelar_concursos();
  d := ent || bol || coalesce(p_diseno, '{}');
  -- Clientes de antes del jardín libre: planta y decoración se vuelven adornos.
  if not d ? 'objetos' then
    d := d || jsonb_build_object('objetos', coalesce((select jsonb_agg(o) from (
      select jsonb_build_array((d->>'jardin')::int - 1, 3, 4) o where jsonb_typeof(d->'jardin') = 'number' and (d->>'jardin')::int between 1 and 9
      union all
      select jsonb_build_array((d->>'decoracion')::int + 8, 5, 4) where jsonb_typeof(d->'decoracion') = 'number' and (d->>'decoracion')::int between 1 and 9) x), '[]'::jsonb));
  end if;
  v_mural := d->'mural';
  if v_mural is not null and v_mural <> 'null'::jsonb and (jsonb_typeof(v_mural) <> 'string' or (d->>'mural') !~ '^[0-9a-f]+$' or char_length(d->>'mural') <> 256) then
    raise exception 'Diseño no válido (mural).';
  end if;
  v := jsonb_build_object(
    'pisos', public.casa_entero(d, 'pisos', 1, 3), 'techoEstilo', public.casa_entero(d, 'techoEstilo', 0, 5),
    'material', public.casa_entero(d, 'material', 0, 9), 'pared', public.casa_entero(d, 'pared', 0, 19),
    'techo', public.casa_entero(d, 'techo', 0, 19), 'puerta', public.casa_entero(d, 'puerta', 0, 19),
    'marco', public.casa_entero(d, 'marco', 0, 19), 'ventana', public.casa_entero(d, 'ventana', 0, 5),
    'balcon', public.casa_booleano(d, 'balcon'), 'toldo', public.casa_booleano(d, 'toldo'),
    'neon', public.casa_booleano(d, 'neon'), 'luz', public.casa_booleano(d, 'luz'))
  || jsonb_build_object(
    'puertaEstilo', public.casa_entero(d, 'puertaEstilo', 0, 5), 'paredBaja', public.casa_entero(d, 'paredBaja', 0, 20),
    'neonColor', public.casa_entero(d, 'neonColor', 0, 19), 'cercaEstilo', public.casa_entero(d, 'cercaEstilo', 0, 2),
    'persianas', public.casa_booleano(d, 'persianas'), 'macetas', public.casa_booleano(d, 'macetas'),
    'enredadera', public.casa_booleano(d, 'enredadera'), 'chimenea', public.casa_booleano(d, 'chimenea'),
    'placa', public.casa_booleano(d, 'placa'), 'porche', public.casa_booleano(d, 'porche'), 'cerca', public.casa_booleano(d, 'cerca'))
  || jsonb_build_object(
    'paneles', public.casa_booleano(d, 'paneles'), 'antena', public.casa_booleano(d, 'antena'),
    'bandera', public.casa_booleano(d, 'bandera'), 'guirnalda', public.casa_booleano(d, 'guirnalda'),
    'lucesNavidad', public.casa_booleano(d, 'lucesNavidad'), 'corona', public.casa_booleano(d, 'corona'), 'nieve', public.casa_booleano(d, 'nieve'),
    'muralLugar', public.casa_entero(d, 'muralLugar', 0, 2), 'suelo', public.casa_entero(d, 'suelo', 0, 5),
    'objetos', public.casa_objetos(d->'objetos'),
    'mural', case when v_mural is null or v_mural = 'null'::jsonb or (d->>'mural') !~ '[1-9a-f]' then 'null'::jsonb else v_mural end);
  select parcela into v_parcela from public.casas where perfil_id = v_uid;
  if v_parcela is null then
    lock table public.casas in share row exclusive mode;
    select min(g)::smallint into v_parcela from generate_series(0, 47) g where g not in (select parcela from public.casas);
    if v_parcela is null then raise exception 'El Barrio está lleno por ahora. Pronto abrimos más parcelas.'; end if;
  end if;
  insert into public.casas (perfil_id, parcela, diseno, actualizada) values (v_uid, v_parcela, v, now())
  on conflict (perfil_id) do update set diseno = excluded.diseno, actualizada = now();
  return v_parcela;
end $$;

create or replace function public.quitar_casa() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.congelar_concursos();
  delete from public.casas where perfil_id = auth.uid();
end $$;
