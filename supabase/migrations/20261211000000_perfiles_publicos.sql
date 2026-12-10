-- Perfiles públicos (decisión docs/decisiones/0028, paso 2): la tabla perfiles_publicos,
-- con solo las columnas que cualquier persona con sesión puede ver de otra (nunca DNI,
-- teléfono, mail ni patente), y el disparador que la mantiene igual a perfiles.
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y en «MotoYa Producción» solo con el OK del dueño: Supabase > SQL Editor > pegar este
-- archivo > Run. Va entera en una transacción: si algo falla, no cambia nada. Después,
-- correr supabase/pruebas/perfiles_publicos.sql y revisar el Security Advisor.
--
-- El resultado es el mismo que supabase/schemas/perfiles_publicos.sql, más la copia de los
-- perfiles que ya existen.

begin;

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

revoke all on table public.perfiles_publicos from anon, authenticated;
grant select on table public.perfiles_publicos to authenticated;

drop policy if exists "Con sesión se ven los perfiles públicos" on public.perfiles_publicos;
create policy "Con sesión se ven los perfiles públicos"
  on public.perfiles_publicos for select
  to authenticated
  using (true);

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

revoke execute on function public.copiar_perfil_publico() from public, anon, authenticated;

drop trigger if exists copiar_perfil_publico on public.perfiles;
create trigger copiar_perfil_publico
  after insert or update on public.perfiles
  for each row execute function public.copiar_perfil_publico();

-- Los perfiles que ya existen.
insert into public.perfiles_publicos
  (id, nombre_completo, ciudad, bio, moto_marca, moto_modelo, moto_anio)
select id, nombre_completo, ciudad, bio, moto_marca, moto_modelo, moto_anio
from public.perfiles
on conflict (id) do nothing;

commit;
