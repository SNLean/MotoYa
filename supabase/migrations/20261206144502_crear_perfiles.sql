-- Perfil privado de cada cuenta de MotoYa (uno por cuenta de Supabase Auth).
-- Tiene DNI, teléfono y patente: solo la dueña o el dueño de la cuenta puede leerlo.
-- Cuando haya perfiles públicos (para que otras personas vean nombre y moto),
-- irán en una vista o tabla aparte, sin estos datos.
--
-- Para crearla: Supabase > SQL Editor > pegar este archivo > Run.

create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre_completo text not null check (char_length(nombre_completo) between 3 and 80),
  -- Solo números, 7 u 8. Un DNI por cuenta.
  dni text not null unique check (dni ~ '^[0-9]{7,8}$'),
  -- Código de área + número, 10 números, sin 0 ni 15.
  telefono text not null check (telefono ~ '^[0-9]{10}$'),
  moto_marca text check (char_length(moto_marca) <= 30),
  moto_modelo text check (char_length(moto_modelo) <= 40),
  moto_anio smallint check (moto_anio >= 1950),
  -- Mercosur (A123BCD) o anterior (123ABC), sin espacios.
  moto_patente text check (moto_patente ~ '^([A-Z][0-9]{3}[A-Z]{3}|[0-9]{3}[A-Z]{3})$'),
  ciudad text check (char_length(ciudad) <= 60),
  bio text check (char_length(bio) <= 300),
  creado_en timestamptz not null default now(),
  -- La moto va completa o no va.
  constraint moto_completa check (
    (moto_marca is null and moto_modelo is null and moto_anio is null and moto_patente is null)
    or (moto_marca is not null and moto_modelo is not null and moto_anio is not null and moto_patente is not null)
  )
);

alter table public.perfiles enable row level security;

-- Desde 2026 las tablas nuevas no quedan expuestas a la API solas: se habilita a mano
-- y solo para personas con sesión. Sin sesión (anon) no se puede leer nada.
grant select, insert, update on table public.perfiles to authenticated;

create policy "Cada persona ve su perfil"
  on public.perfiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Cada persona crea su perfil"
  on public.perfiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Cada persona edita su perfil"
  on public.perfiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
;
