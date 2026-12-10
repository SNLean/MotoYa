-- Perfil público de cada cuenta: lo que cualquier persona con sesión puede ver de otra
-- (el tipo `PerfilPublico` de la app). Nunca DNI, teléfono, mail ni patente: esos datos
-- quedan en `perfiles`, que solo ve su dueña o dueño (decisiones 0004 y 0028).
--
-- Nadie la escribe desde la app: la llena el disparador de `perfiles`, con una copia de
-- las columnas públicas cada vez que se crea o se edita un perfil. Se borra sola con el
-- perfil (y el perfil, con la cuenta).
--
-- Para crearla: Supabase > SQL Editor > pegar este archivo > Run (después de perfiles.sql).

create table if not exists public.perfiles_publicos (
  id uuid primary key references public.perfiles (id) on delete cascade,
  nombre_completo text not null,
  ciudad text,
  bio text,
  moto_marca text,
  moto_modelo text,
  moto_anio smallint
);

alter table public.perfiles_publicos enable row level security;

-- Sin sesión (anon) no se ve nada; con sesión, solo se lee.
revoke all on table public.perfiles_publicos from anon, authenticated;
grant select on table public.perfiles_publicos to authenticated;

create policy "Con sesión se ven los perfiles públicos"
  on public.perfiles_publicos for select
  to authenticated
  using (true);

-- Copia las columnas públicas de un perfil. Corre con los permisos de quien la creó
-- (security definer) porque `authenticated` no puede escribir en perfiles_publicos; el
-- search_path vacío obliga a nombrar cada tabla con su esquema.
create or replace function public.copiar_perfil_publico()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  insert into public.perfiles_publicos
    (id, nombre_completo, ciudad, bio, moto_marca, moto_modelo, moto_anio)
  values
    (new.id, new.nombre_completo, new.ciudad, new.bio, new.moto_marca, new.moto_modelo, new.moto_anio)
  on conflict (id) do update set
    nombre_completo = excluded.nombre_completo,
    ciudad = excluded.ciudad,
    bio = excluded.bio,
    moto_marca = excluded.moto_marca,
    moto_modelo = excluded.moto_modelo,
    moto_anio = excluded.moto_anio;
  return new;
end;
$$;

-- Solo la usa el disparador: nadie la llama directo.
revoke execute on function public.copiar_perfil_publico() from public, anon, authenticated;

drop trigger if exists copiar_perfil_publico on public.perfiles;
create trigger copiar_perfil_publico
  after insert or update on public.perfiles
  for each row execute function public.copiar_perfil_publico();
