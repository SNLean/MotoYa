-- No habilitar la colección privada antes de desplegar el bloqueo bilateral del muro.
do $$
begin
  if not exists (select from pg_policies where schemaname = 'public'
    and tablename = 'publicaciones' and policyname = 'muro_visible' and permissive = 'RESTRICTIVE') then
    raise exception 'Aplicar la moderación del muro antes de Guardados';
  end if;
end $$;

create table public.guardados (
  persona_id uuid not null references public.perfiles on delete cascade,
  publicacion_id uuid not null references public.publicaciones on delete cascade,
  guardado_en timestamptz not null default now(),
  primary key (persona_id, publicacion_id)
);
create index guardados_por_fecha on public.guardados (persona_id, guardado_en desc, publicacion_id);
alter table public.guardados enable row level security;
revoke all on public.guardados from public, anon, authenticated;
grant select, delete on public.guardados to authenticated;
grant insert (persona_id, publicacion_id) on public.guardados to authenticated;
create policy mis_guardados on public.guardados to authenticated
  using (persona_id = (select auth.uid()) and (select privado.sesion_verificada())
    and exists (select from public.publicaciones p where p.id = publicacion_id))
  with check (persona_id = (select auth.uid()) and (select privado.sesion_verificada())
    and exists (select from public.publicaciones p where p.id = publicacion_id));
