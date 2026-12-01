-- El Barrio del 3D World: una parcela y una casita por persona registrada.
-- El diseño es un jsonb pequeño (colores e índices de lib/mundo3d/casa.ts); la parcela la asigna guardar_casa().
create table public.casas (
  perfil_id   uuid primary key references public.perfiles (id) on delete cascade,
  parcela     smallint not null unique check (parcela >= 0 and parcela < 18), -- 18 = PARCELAS.length en lib/mundo3d/mapa.ts
  diseno      jsonb not null,
  actualizada timestamptz not null default now()
);
alter table public.casas enable row level security;
create policy "lectura pública" on public.casas for select using (true);
grant select on public.casas to anon, authenticated;

-- Guarda (o crea) la casita de quien llama. Valida cada campo y, si es nueva, le da la parcela libre más baja.
create function public.guardar_casa(p_pared int, p_techo int, p_puerta int, p_ventana int, p_luz boolean, p_jardin int)
returns smallint language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_parcela smallint;
begin
  if v_uid is null then raise exception 'Entra a tu cuenta para construir tu casita.'; end if;
  if p_pared not between 0 and 7 or p_techo not between 0 and 7 or p_puerta not between 0 and 7
     or p_ventana not between 0 and 2 or p_jardin not between 0 and 3 or p_luz is null then
    raise exception 'Diseño no válido.';
  end if;
  select parcela into v_parcela from public.casas where perfil_id = v_uid;
  if v_parcela is null then
    lock table public.casas in share row exclusive mode;
    select min(g)::smallint into v_parcela from generate_series(0, 17) g where g not in (select parcela from public.casas);
    if v_parcela is null then raise exception 'El Barrio está lleno por ahora. Pronto abrimos más parcelas.'; end if;
  end if;
  insert into public.casas (perfil_id, parcela, diseno, actualizada)
  values (v_uid, v_parcela, jsonb_build_object('pared', p_pared, 'techo', p_techo, 'puerta', p_puerta, 'ventana', p_ventana, 'luz', p_luz, 'jardin', p_jardin), now())
  on conflict (perfil_id) do update set diseno = excluded.diseno, actualizada = now();
  return v_parcela;
end $$;
revoke execute on function public.guardar_casa(int, int, int, int, boolean, int) from public, anon;
grant execute on function public.guardar_casa(int, int, int, int, boolean, int) to authenticated;

-- Deja la parcela libre (borra la casita propia).
create function public.quitar_casa() returns void language sql security definer set search_path = '' as $$
  delete from public.casas where perfil_id = auth.uid();
$$;
revoke execute on function public.quitar_casa() from public, anon;
grant execute on function public.quitar_casa() to authenticated;
