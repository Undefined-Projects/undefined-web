-- Galería de fotos de cada evento (para el resumen en /eventos/<slug>). Las imágenes viven en el bucket "eventos".
create table public.evento_fotos (
  id         uuid primary key default gen_random_uuid(),
  evento_id  uuid not null references public.eventos (id) on delete cascade,
  url        text not null,
  ruta       text,               -- ruta en Storage (para borrarla)
  pie        text check (pie is null or char_length(pie) <= 200),
  orden      int not null default 0,
  creado_en  timestamptz not null default now()
);
create index evento_fotos_evento on public.evento_fotos (evento_id, orden);
alter table public.evento_fotos enable row level security;
create policy "lectura pública" on public.evento_fotos for select using (true);
create policy "admin" on public.evento_fotos for all using (public.es_admin()) with check (public.es_admin());
