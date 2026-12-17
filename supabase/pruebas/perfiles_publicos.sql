-- Prueba de la RLS de perfiles y perfiles_publicos (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea dos cuentas de mentira (Ana y Beto) dentro de una
-- transacción, actúa como cada una y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Perfiles públicos: todo bien». Si una
-- regla falla, corta con un error que dice cuál.

begin;

with cuentas as (
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'ana.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'beto.prueba@example.com', 'authenticated', 'authenticated')
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;

-- Una sesión por cuenta, ya con el código del mail puesto (supabase/schemas/codigo_de_ingreso.sql).
insert into auth.sessions (id, user_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';
insert into privado.sesiones_verificadas (sesion_id, persona_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';

insert into public.perfiles
  (id, nombre_completo, dni, telefono, moto_marca, moto_modelo, moto_anio, moto_patente,
   terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111',
   'Honda', 'XR 150L', 2021, 'A123BCD', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222',
   null, null, null, null, 1, now());

-- La tabla pública no tiene ninguna columna privada.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'perfiles_publicos'
      and column_name in ('dni', 'telefono', 'email', 'moto_patente', 'terminos_version', 'terminos_aceptados_en')
  ) then
    raise exception 'perfiles_publicos tiene una columna privada';
  end if;
end $$;

-- Sin sesión no se ve nada.
set local role anon;
do $$
begin
  perform 1 from public.perfiles_publicos;
  raise exception 'anon pudo leer perfiles_publicos';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana, con su sesión.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);

do $$
begin
  if (select count(*) from public.perfiles_publicos
      where id = '00000000-0000-4000-8000-00000000000b') <> 1 then
    raise exception 'Ana no ve el perfil público de Beto';
  end if;
  if (select count(*) from public.perfiles
      where id = '00000000-0000-4000-8000-00000000000b') <> 0 then
    raise exception 'Ana ve el perfil privado de Beto (DNI, teléfono)';
  end if;
  update public.perfiles set bio = 'hackeado' where id = '00000000-0000-4000-8000-00000000000b';
  if found then raise exception 'Ana pudo editar el perfil de Beto'; end if;
end $$;

-- Nadie escribe la tabla pública directo, ni la suya.
do $$
begin
  update public.perfiles_publicos set nombre_completo = 'Otro'
    where id = '00000000-0000-4000-8000-00000000000a';
  raise exception 'Ana pudo editar perfiles_publicos directo';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  insert into public.perfiles_publicos (id, nombre_completo)
    values ('00000000-0000-4000-8000-00000000000c', 'Falso');
  raise exception 'Ana pudo crear un perfil público directo';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform public.copiar_perfil_publico();
  raise exception 'Ana pudo llamar a copiar_perfil_publico';
exception when insufficient_privilege or feature_not_supported then null;
end $$;

-- Lo que Ana cambia en su perfil llega a su perfil público.
update public.perfiles set ciudad = 'Córdoba', moto_marca = null, moto_modelo = null,
  moto_anio = null, moto_patente = null
  where id = '00000000-0000-4000-8000-00000000000a';
do $$
begin
  if not exists (
    select 1 from public.perfiles_publicos
    where id = '00000000-0000-4000-8000-00000000000a'
      and ciudad = 'Córdoba' and moto_marca is null
  ) then
    raise exception 'el perfil público de Ana no se actualizó';
  end if;
end $$;

reset role;
select 'Perfiles públicos: todo bien' as resultado;

rollback;
