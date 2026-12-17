-- No publicar DELETE de amistades: su clave primaria contiene los dos perfiles.
-- Cada cliente escucha únicamente su propia señal y vuelve a consultar con RLS.
create table public.cambios_amistad (
  id uuid primary key default gen_random_uuid(),
  persona uuid not null unique references public.perfiles(id) on delete cascade,
  revision bigint not null default 1
);
alter table public.cambios_amistad enable row level security;
revoke all on public.cambios_amistad from public, anon, authenticated;
grant select on public.cambios_amistad to authenticated;
create policy cambios_propios on public.cambios_amistad for select to authenticated
  using (persona = (select auth.uid()) and (select privado.sesion_verificada()));

create function privado.avisar_cambio_amistad() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a uuid;
  b uuid;
begin
  if tg_table_name = 'amistades' then
    a := coalesce(new.persona_a,old.persona_a);
    b := coalesce(new.persona_b,old.persona_b);
  else
    a := coalesce(new.de_id,old.de_id);
    b := coalesce(new.para_id,old.para_id);
    -- Al aceptar, el alta de la amistad ya envió la señal.
    if tg_op = 'DELETE' and exists (
      select from public.amistades where persona_a=least(a,b) and persona_b=greatest(a,b)
    ) then return null; end if;
  end if;
  insert into public.cambios_amistad as c (persona)
    select id from public.perfiles where id in (a,b) order by id
    on conflict (persona) do update set revision=c.revision+1;
  return null;
end;
$$;
revoke all on function privado.avisar_cambio_amistad() from public, anon, authenticated;
create trigger cambios_solicitudes after insert or delete on public.solicitudes_amistad
  for each row execute function privado.avisar_cambio_amistad();
create trigger cambios_amigos after insert or delete on public.amistades
  for each row execute function privado.avisar_cambio_amistad();
alter publication supabase_realtime add table public.cambios_amistad;
