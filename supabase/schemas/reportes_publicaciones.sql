create table public.reportes_publicaciones (
  publicacion_id uuid not null references public.publicaciones on delete cascade,
  reportante_id uuid not null references public.perfiles on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (publicacion_id, reportante_id)
);
alter table public.reportes_publicaciones enable row level security;
revoke all on public.reportes_publicaciones from public, anon, authenticated;
grant insert (publicacion_id, reportante_id) on public.reportes_publicaciones to authenticated;
create policy reportar_ajena on public.reportes_publicaciones for insert to authenticated
  with check ((select privado.sesion_verificada()) and reportante_id = (select auth.uid())
    and exists (select from public.publicaciones p where p.id = publicacion_id and p.autor_id <> (select auth.uid())));
