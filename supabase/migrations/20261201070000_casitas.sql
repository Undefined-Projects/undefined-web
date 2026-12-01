-- El Barrio del 3D World: una parcela y una casita por persona registrada.
-- El diseño es un jsonb pequeño (ver DisenoCasa en lib/mundo3d/casa.ts); la parcela la asigna guardar_casa().
create table public.casas (
  perfil_id   uuid primary key references public.perfiles (id) on delete cascade,
  parcela     smallint not null unique check (parcela >= 0 and parcela < 18), -- 18 = PARCELAS.length en lib/mundo3d/mapa.ts
  diseno      jsonb not null check (pg_column_size(diseno) < 1024),
  actualizada timestamptz not null default now()
);
alter table public.casas enable row level security;
create policy "lectura pública" on public.casas for select using (true);
grant select on public.casas to anon, authenticated;

-- Entero de un campo del diseño, dentro de su rango (si no, error).
create function public.casa_entero(p jsonb, k text, a int, b int) returns int language plpgsql immutable set search_path = '' as $$
declare v int;
begin
  if jsonb_typeof(p -> k) <> 'number' then raise exception 'Diseño no válido (%).', k; end if;
  v := (p ->> k)::int;
  if v < a or v > b or (p ->> k)::numeric <> v then raise exception 'Diseño no válido (%).', k; end if;
  return v;
end $$;
create function public.casa_booleano(p jsonb, k text) returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p -> k) <> 'boolean' then raise exception 'Diseño no válido (%).', k; end if;
  return (p ->> k)::boolean;
end $$;

-- Guarda (o crea) la casita de quien llama. Valida cada campo (mismos rangos que RANGOS en casa.ts)
-- y, si es nueva, le da la parcela libre más baja.
create function public.guardar_casa(p_diseno jsonb) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_parcela smallint; v jsonb;
begin
  if v_uid is null then raise exception 'Entra a tu cuenta para construir tu casita.'; end if;
  v := jsonb_build_object(
    'pisos', public.casa_entero(p_diseno, 'pisos', 1, 3), 'techoEstilo', public.casa_entero(p_diseno, 'techoEstilo', 0, 2),
    'material', public.casa_entero(p_diseno, 'material', 0, 3), 'pared', public.casa_entero(p_diseno, 'pared', 0, 11),
    'techo', public.casa_entero(p_diseno, 'techo', 0, 11), 'puerta', public.casa_entero(p_diseno, 'puerta', 0, 11),
    'marco', public.casa_entero(p_diseno, 'marco', 0, 11), 'ventana', public.casa_entero(p_diseno, 'ventana', 0, 3),
    'jardin', public.casa_entero(p_diseno, 'jardin', 0, 5),
    'balcon', public.casa_booleano(p_diseno, 'balcon'), 'toldo', public.casa_booleano(p_diseno, 'toldo'),
    'neon', public.casa_booleano(p_diseno, 'neon'), 'luz', public.casa_booleano(p_diseno, 'luz'));
  select parcela into v_parcela from public.casas where perfil_id = v_uid;
  if v_parcela is null then
    lock table public.casas in share row exclusive mode;
    select min(g)::smallint into v_parcela from generate_series(0, 17) g where g not in (select parcela from public.casas);
    if v_parcela is null then raise exception 'El Barrio está lleno por ahora. Pronto abrimos más parcelas.'; end if;
  end if;
  insert into public.casas (perfil_id, parcela, diseno, actualizada) values (v_uid, v_parcela, v, now())
  on conflict (perfil_id) do update set diseno = excluded.diseno, actualizada = now();
  return v_parcela;
end $$;
revoke execute on function public.guardar_casa(jsonb) from public, anon;
grant execute on function public.guardar_casa(jsonb) to authenticated;

-- Deja la parcela libre (borra la casita propia).
create function public.quitar_casa() returns void language sql security definer set search_path = '' as $$
  delete from public.casas where perfil_id = auth.uid();
$$;
revoke execute on function public.quitar_casa() from public, anon;
grant execute on function public.quitar_casa() to authenticated;
