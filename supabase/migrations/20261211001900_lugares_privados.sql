create table public.lugares_privados (
  persona_id uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('hogar', 'trabajo')),
  direccion text not null check (char_length(btrim(direccion)) between 1 and 512),
  latitud double precision not null check (latitud between -90 and 90),
  longitud double precision not null check (longitud between -180 and 180),
  primary key (persona_id, tipo)
);

alter table public.lugares_privados enable row level security;
revoke all on public.lugares_privados from public, anon, authenticated;
grant select, insert, update, delete on public.lugares_privados to authenticated;
create policy solo_mis_lugares on public.lugares_privados for all to authenticated
  using (persona_id = (select auth.uid()) and (select privado.sesion_verificada()))
  with check (persona_id = (select auth.uid()) and (select privado.sesion_verificada()));
