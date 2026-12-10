-- Amistades y solicitudes de amistad (decisión docs/decisiones/0028, paso 3): las tablas
-- solicitudes_amistad y amistades, su RLS y la función aceptar_solicitud.
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y en «MotoYa Producción» solo con el OK del dueño: Supabase > SQL Editor > pegar este
-- archivo > Run. Va entera en una transacción: si algo falla, no cambia nada. Después,
-- correr supabase/pruebas/amistades.sql y revisar el Security Advisor.
--
-- El resultado es el mismo que supabase/schemas/amistades.sql (tablas nuevas: se crean una
-- sola vez).

begin;

create table if not exists public.solicitudes_amistad (
  id uuid primary key default gen_random_uuid(),
  de_id uuid not null references public.perfiles (id) on delete cascade,
  para_id uuid not null references public.perfiles (id) on delete cascade,
  creada_en timestamptz not null default now(),
  constraint solicitud_a_otra_persona check (de_id <> para_id)
);

-- Una sola solicitud entre dos personas, la mande quien la mande.
create unique index if not exists solicitudes_amistad_un_par
  on public.solicitudes_amistad (least(de_id, para_id), greatest(de_id, para_id));
create index if not exists solicitudes_amistad_para on public.solicitudes_amistad (para_id);

-- Cada amistad va una vez, con el id menor en `persona_a`.
create table if not exists public.amistades (
  persona_a uuid not null references public.perfiles (id) on delete cascade,
  persona_b uuid not null references public.perfiles (id) on delete cascade,
  creada_en timestamptz not null default now(),
  primary key (persona_a, persona_b),
  constraint amistad_en_orden check (persona_a < persona_b)
);
create index if not exists amistades_persona_b on public.amistades (persona_b);

alter table public.solicitudes_amistad enable row level security;
alter table public.amistades enable row level security;

revoke all on table public.solicitudes_amistad from anon, authenticated;
revoke all on table public.amistades from anon, authenticated;
grant select, insert, delete on table public.solicitudes_amistad to authenticated;
grant select, insert, delete on table public.amistades to authenticated;

create policy "Cada persona ve sus solicitudes"
  on public.solicitudes_amistad for select
  to authenticated
  using ((select auth.uid()) in (de_id, para_id));

-- Se manda en nombre propio y no a quien ya es amiga o amigo.
create policy "Cada persona manda sus solicitudes"
  on public.solicitudes_amistad for insert
  to authenticated
  with check (
    (select auth.uid()) = de_id
    and not exists (
      select 1 from public.amistades a
      where a.persona_a = least(de_id, para_id) and a.persona_b = greatest(de_id, para_id)
    )
  );

-- Quien la mandó la cancela; quien la recibió la rechaza.
create policy "Cada persona borra sus solicitudes"
  on public.solicitudes_amistad for delete
  to authenticated
  using ((select auth.uid()) in (de_id, para_id));

create policy "Cada persona ve sus amistades"
  on public.amistades for select
  to authenticated
  using ((select auth.uid()) in (persona_a, persona_b));

-- Una amistad solo nace de una solicitud que la otra persona le mandó a quien la crea.
create policy "Cada persona acepta las solicitudes que recibió"
  on public.amistades for insert
  to authenticated
  with check (
    (select auth.uid()) in (persona_a, persona_b)
    and exists (
      select 1 from public.solicitudes_amistad s
      where s.para_id = (select auth.uid())
        and least(s.de_id, s.para_id) = persona_a
        and greatest(s.de_id, s.para_id) = persona_b
    )
  );

create policy "Cada persona termina sus amistades"
  on public.amistades for delete
  to authenticated
  using ((select auth.uid()) in (persona_a, persona_b));

-- Acepta una solicitud recibida: crea la amistad y borra la solicitud en una sola
-- transacción. Corre con los permisos de quien la llama (security invoker), así que la
-- RLS de arriba decide; devuelve el id de la nueva amiga o el nuevo amigo, o null si la
-- solicitud no existe o no era para quien llama.
create or replace function public.aceptar_solicitud(solicitud uuid)
  returns uuid
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  de uuid;
begin
  select s.de_id into de
  from public.solicitudes_amistad s
  where s.id = solicitud and s.para_id = (select auth.uid());
  if de is null then
    return null;
  end if;
  insert into public.amistades (persona_a, persona_b)
  values (least(de, (select auth.uid())), greatest(de, (select auth.uid())))
  on conflict do nothing;
  delete from public.solicitudes_amistad where id = solicitud;
  return de;
end;
$$;

revoke execute on function public.aceptar_solicitud(uuid) from public, anon;
grant execute on function public.aceptar_solicitud(uuid) to authenticated;

commit;
