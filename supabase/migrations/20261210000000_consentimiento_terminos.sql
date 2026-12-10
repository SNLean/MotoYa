-- Consentimiento expreso a la política de privacidad y a los términos y condiciones
-- (Ley 25.326, arts. 5 y 6; decisión docs/decisiones/0027). Guarda en cada perfil qué versión
-- aceptó la persona y cuándo, exige ese dato para crear un perfil nuevo y deja que la persona
-- edite solo los datos de su perfil, no la constancia del consentimiento.
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y después en «MotoYa Producción»: Supabase > SQL Editor > pegar este archivo > Run. Va
-- entera en una transacción: si algo falla, no cambia nada. Antes de publicar la versión de
-- la app que manda estas columnas (una app vieja sin ellas ya no podrá crear perfiles).
--
-- Los perfiles que ya existen quedan con las dos columnas vacías: no aceptaron ninguna
-- versión y no se inventa una aceptación. Pedírsela en el próximo ingreso está pendiente
-- (docs/roadmap/politica-de-privacidad-y-consentimiento.md).
--
-- El resultado es el mismo que supabase/schemas/perfiles.sql.

begin;

alter table public.perfiles
  add column if not exists terminos_version smallint check (terminos_version >= 1),
  add column if not exists terminos_aceptados_en timestamptz;

alter table public.perfiles
  drop constraint if exists terminos_completos,
  add constraint terminos_completos
    check ((terminos_version is null) = (terminos_aceptados_en is null));

-- Sin el consentimiento a la política y los términos no se crea ningún perfil.
drop policy if exists "Cada persona crea su perfil" on public.perfiles;
create policy "Cada persona crea su perfil"
  on public.perfiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and terminos_version is not null
    and terminos_aceptados_en is not null
  );

-- Editar, solo los datos del perfil (antes era toda la fila). Las políticas de SELECT y
-- UPDATE no cambian.
revoke update on table public.perfiles from authenticated;
grant update (
  nombre_completo, dni, telefono, moto_marca, moto_modelo, moto_anio, moto_patente, ciudad, bio
) on table public.perfiles to authenticated;

commit;

-- Para comprobarlo después de aplicarla (tiene que devolver las dos columnas):
-- select column_name, data_type, is_nullable from information_schema.columns
--   where table_schema = 'public' and table_name = 'perfiles' and column_name like 'terminos%';
