-- Casitas v2: más detalles de personalización. Los campos nuevos son opcionales (si faltan, toman su valor inicial),
-- así que los diseños guardados antes siguen siendo válidos. Rangos iguales a RANGOS / BOOLEANOS en lib/mundo3d/casa.ts.
create or replace function public.guardar_casa(p_diseno jsonb) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_parcela smallint; v jsonb;
  ent constant jsonb := '{"puertaEstilo":0,"paredBaja":12,"neonColor":1,"decoracion":0}';
  bol constant jsonb := '{"persianas":false,"macetas":false,"enredadera":false,"chimenea":false,"placa":true,"porche":false,"cerca":false}';
  d jsonb;
begin
  if v_uid is null then raise exception 'Entra a tu cuenta para construir tu casita.'; end if;
  d := ent || bol || coalesce(p_diseno, '{}');
  v := jsonb_build_object(
    'pisos', public.casa_entero(d, 'pisos', 1, 3), 'techoEstilo', public.casa_entero(d, 'techoEstilo', 0, 2),
    'material', public.casa_entero(d, 'material', 0, 3), 'pared', public.casa_entero(d, 'pared', 0, 11),
    'techo', public.casa_entero(d, 'techo', 0, 11), 'puerta', public.casa_entero(d, 'puerta', 0, 11),
    'marco', public.casa_entero(d, 'marco', 0, 11), 'ventana', public.casa_entero(d, 'ventana', 0, 3),
    'jardin', public.casa_entero(d, 'jardin', 0, 5),
    'balcon', public.casa_booleano(d, 'balcon'), 'toldo', public.casa_booleano(d, 'toldo'),
    'neon', public.casa_booleano(d, 'neon'), 'luz', public.casa_booleano(d, 'luz'))
  || jsonb_build_object(
    'puertaEstilo', public.casa_entero(d, 'puertaEstilo', 0, 3), 'paredBaja', public.casa_entero(d, 'paredBaja', 0, 12),
    'neonColor', public.casa_entero(d, 'neonColor', 0, 11), 'decoracion', public.casa_entero(d, 'decoracion', 0, 5),
    'persianas', public.casa_booleano(d, 'persianas'), 'macetas', public.casa_booleano(d, 'macetas'),
    'enredadera', public.casa_booleano(d, 'enredadera'), 'chimenea', public.casa_booleano(d, 'chimenea'),
    'placa', public.casa_booleano(d, 'placa'), 'porche', public.casa_booleano(d, 'porche'), 'cerca', public.casa_booleano(d, 'cerca'));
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
