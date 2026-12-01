-- Intereses del perfil público, en formato de etiquetas: hasta 12, de 2 a 24 caracteres cada una.
create function public.intereses_validos(t text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(array_length(t, 1), 0) <= 12
     and not exists (select 1 from unnest(t) x where char_length(x) not between 2 and 24 or x <> btrim(x))
$$;

alter table public.perfiles
  add column intereses text[] not null default '{}'
  check (public.intereses_validos(intereses));

grant update (intereses) on public.perfiles to authenticated;
