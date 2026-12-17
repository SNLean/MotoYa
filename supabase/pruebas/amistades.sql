-- Prueba de la RLS de solicitudes_amistad y amistades (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea tres cuentas de mentira (Ana, Beto y Caro) dentro de una
-- transacción, actúa como cada una y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Amistades: todo bien».

begin;

with cuentas as (
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'ana.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'beto.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000c', 'caro.prueba@example.com', 'authenticated', 'authenticated')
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

insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222', 1, now()),
  ('00000000-0000-4000-8000-00000000000c', 'Caro Prueba', '33333333', '3333333333', 1, now());

-- Sin sesión no se ve nada.
set local role anon;
do $$
begin
  perform 1 from public.solicitudes_amistad;
  raise exception 'anon pudo leer solicitudes_amistad';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform 1 from public.amistades;
  raise exception 'anon pudo leer amistades';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana le manda una solicitud a Beto.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);

insert into public.solicitudes_amistad (id, de_id, para_id) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000000a',
   '00000000-0000-4000-8000-00000000000b');

do $$
begin
  -- No se manda una solicitud en nombre de otra persona.
  begin
    insert into public.solicitudes_amistad (de_id, para_id) values
      ('00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-00000000000b');
    raise exception 'Ana mandó una solicitud en nombre de Caro';
  exception when insufficient_privilege then null;
  end;
  -- Ana no se hace amiga de Beto sola: la solicitud es de ella, no para ella.
  begin
    insert into public.amistades (persona_a, persona_b) values
      ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
    raise exception 'Ana creó una amistad sin que Beto aceptara';
  exception when insufficient_privilege then null;
  end;
  if public.aceptar_solicitud('00000000-0000-4000-8000-0000000000f1') is not null then
    raise exception 'Ana aceptó su propia solicitud';
  end if;
end $$;

-- Caro no ve la solicitud de Ana a Beto ni la puede borrar.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000c"}', true);
do $$
begin
  if exists (select 1 from public.solicitudes_amistad) then
    raise exception 'Caro ve una solicitud entre otras personas';
  end if;
  delete from public.solicitudes_amistad where id = '00000000-0000-4000-8000-0000000000f1';
  if found then raise exception 'Caro borró una solicitud ajena'; end if;
  if public.aceptar_solicitud('00000000-0000-4000-8000-0000000000f1') is not null then
    raise exception 'Caro aceptó una solicitud que no era para ella';
  end if;
end $$;

-- Beto la ve y la acepta.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  if (select count(*) from public.solicitudes_amistad) <> 1 then
    raise exception 'Beto no ve la solicitud que recibió';
  end if;
  if public.aceptar_solicitud('00000000-0000-4000-8000-0000000000f1')
     is distinct from '00000000-0000-4000-8000-00000000000a' then
    raise exception 'Beto no pudo aceptar la solicitud de Ana';
  end if;
  if exists (select 1 from public.solicitudes_amistad) then
    raise exception 'la solicitud aceptada no se borró';
  end if;
  if (select count(*) from public.amistades) <> 1 then
    raise exception 'Beto no ve su amistad con Ana';
  end if;
  -- Ya son amigos: no hay solicitud nueva entre ellos.
  begin
    insert into public.solicitudes_amistad (de_id, para_id) values
      ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a');
    raise exception 'Beto mandó una solicitud a quien ya es su amiga';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Caro no ve la amistad de Ana y Beto ni la puede terminar.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000c"}', true);
do $$
begin
  if exists (select 1 from public.amistades) then
    raise exception 'Caro ve una amistad entre otras personas';
  end if;
  delete from public.amistades;
  if found then raise exception 'Caro terminó una amistad ajena'; end if;
end $$;

-- Ana la termina.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
do $$
begin
  delete from public.amistades;
  if not found then raise exception 'Ana no pudo terminar su amistad con Beto'; end if;
end $$;

reset role;
select 'Amistades: todo bien' as resultado;

rollback;
