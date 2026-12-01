-- Contador de visitas por sección y día. No guarda nada de la persona (ni IP, ni cuenta, ni navegador):
-- solo cuántas veces se abrió cada ruta cada día (hora de Chihuahua).
create table public.visitas (
  ruta  text not null check (ruta ~ '^/[a-z0-9/_*-]{0,100}$'),
  dia   date not null default (now() at time zone 'America/Chihuahua')::date,
  n     integer not null default 0 check (n >= 0),
  primary key (ruta, dia)
);
alter table public.visitas enable row level security;
create policy "admin lee visitas" on public.visitas for select using (public.es_admin());

-- Suma una visita a la ruta (si p_contar) y devuelve el total del sitio. Lo llama el navegador al cambiar de página.
create function public.registrar_visita(p_ruta text, p_contar boolean default true) returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  if p_contar and p_ruta ~ '^/[a-z0-9/_*-]{0,100}$' and p_ruta !~ '^/(admin|keystatic|api|auth)(/|$)' then
    insert into public.visitas (ruta, dia, n) values (p_ruta, (now() at time zone 'America/Chihuahua')::date, 1)
    on conflict (ruta, dia) do update set n = public.visitas.n + 1;
  end if;
  return (select coalesce(sum(n), 0) from public.visitas);
end $$;
revoke execute on function public.registrar_visita(text, boolean) from public;
grant execute on function public.registrar_visita(text, boolean) to anon, authenticated;
