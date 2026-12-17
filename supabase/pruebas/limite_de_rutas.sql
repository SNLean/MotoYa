-- Prueba del límite de pedidos de ruta (decisión docs/decisiones/0028, paso 9).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea dos cuentas de mentira dentro de una transacción y termina
-- con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Límite de rutas: todo bien».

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

set local role anon;
do $$
begin
  perform public.gastar_pedido_de_ruta();
  raise exception 'anon pudo gastar pedidos de ruta';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform 1 from public.pedidos_de_ruta;
  raise exception 'anon pudo leer pedidos_de_ruta';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana hace 30 pedidos dentro del límite; el 31 queda afuera.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
do $$
begin
  for i in 1..30 loop
    if not public.gastar_pedido_de_ruta() then
      raise exception 'Ana quedó sin cupo en el pedido %', i;
    end if;
  end loop;
  if public.gastar_pedido_de_ruta() then
    raise exception 'Ana pasó el límite de 30 por hora';
  end if;
end $$;
do $$
begin
  perform 1 from public.pedidos_de_ruta;
  raise exception 'Ana pudo leer pedidos_de_ruta';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  delete from public.pedidos_de_ruta;
  raise exception 'Ana pudo borrar su cuenta de pedidos';
exception when insufficient_privilege then null;
end $$;

-- El límite de Ana no toca a Beto.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  if not public.gastar_pedido_de_ruta() then
    raise exception 'Beto quedó sin cupo por los pedidos de Ana';
  end if;
end $$;

reset role;
select 'Límite de rutas: todo bien' as resultado;

rollback;
