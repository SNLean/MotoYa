-- Perfil privado de cada cuenta de MotoYa (uno por cuenta de Supabase Auth).
-- Tiene DNI, teléfono y patente: solo la dueña o el dueño de la cuenta puede leerlo.
-- Lo que ven otras personas (nombre, ciudad, bio y moto sin patente) se copia a
-- perfiles_publicos con un disparador (ver perfiles_publicos.sql).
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
  -- Consentimiento expreso a la política de privacidad y a los términos (Ley 25.326, arts. 5
  -- y 6): qué versión se aceptó y cuándo. Toda fila nueva los trae (ver la política de
  -- INSERT); quedan vacíos solo en los perfiles creados antes de pedirlo (migración
  -- 20261210000000). Los dos van juntos.
  terminos_version smallint check (terminos_version >= 1),
  terminos_aceptados_en timestamptz,
  constraint terminos_completos check ((terminos_version is null) = (terminos_aceptados_en is null)),
  -- La moto va completa o no va.
  constraint moto_completa check (
    (moto_marca is null and moto_modelo is null and moto_anio is null and moto_patente is null)
    or (moto_marca is not null and moto_modelo is not null and moto_anio is not null and moto_patente is not null)
  )
);

alter table public.perfiles enable row level security;

-- Según cómo se creó el proyecto, Supabase les da a anon y authenticated todos los permisos
-- sobre las tablas nuevas (también DELETE y TRUNCATE). Se sacan todos y se dan solo los que
-- hacen falta: sin sesión (anon) no se toca nada; con sesión, leer, crear y editar.
-- Editar, solo los datos del perfil: el id, la fecha de alta y el consentimiento (qué versión
-- se aceptó y cuándo) quedan como se crearon, para que sirvan de constancia.
revoke all on table public.perfiles from anon, authenticated;
grant select, insert on table public.perfiles to authenticated;
grant update (
  nombre_completo, dni, telefono, moto_marca, moto_modelo, moto_anio, moto_patente, ciudad, bio
) on table public.perfiles to authenticated;

create policy "Cada persona ve su perfil"
  on public.perfiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Sin el consentimiento a la política y los términos no se crea ningún perfil.
create policy "Cada persona crea su perfil"
  on public.perfiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and terminos_version is not null
    and terminos_aceptados_en is not null
  );

create policy "Cada persona edita su perfil"
  on public.perfiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
