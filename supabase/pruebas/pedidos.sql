-- Prueba de la RLS y las reglas de pedidos (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea tres cuentas de mentira dentro de una transacción (Ana
-- pide; Beto tiene moto; Caro no) y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Pedidos: todo bien».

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

insert into public.perfiles
  (id, nombre_completo, dni, telefono, moto_marca, moto_modelo, moto_anio, moto_patente,
   terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111',
   'Honda', 'Wave', 2020, 'A123BCD', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222',
   'Yamaha', 'FZ', 2019, 'B123BCD', 1, now()),
  ('00000000-0000-4000-8000-00000000000c', 'Caro Prueba', '33333333', '3333333333',
   null, null, null, null, 1, now());

set local role anon;
do $$
begin
  perform 1 from public.pedidos;
  raise exception 'anon pudo leer pedidos';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana pide dos viajes.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
insert into public.pedidos (id, tipo, solicitante_id, origen, destino, precio_ofrecido) values
  ('00000000-0000-4000-8000-0000000000d1', 'viaje', '00000000-0000-4000-8000-00000000000a',
   'Palermo', 'Belgrano', 3000),
  ('00000000-0000-4000-8000-0000000000d2', 'viaje', '00000000-0000-4000-8000-00000000000a',
   'Caballito', 'Almagro', 2000);

do $$
begin
  begin
    insert into public.pedidos (tipo, solicitante_id, origen, destino, precio_ofrecido) values
      ('viaje', '00000000-0000-4000-8000-00000000000b', 'X', 'Y', 1);
    raise exception 'Ana pidió en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.pedidos (tipo, solicitante_id, origen, destino, precio_ofrecido, estado,
      conductor_id)
    values ('viaje', '00000000-0000-4000-8000-00000000000a', 'X', 'Y', 1, 'aceptado',
      '00000000-0000-4000-8000-00000000000b');
    raise exception 'Ana creó un pedido ya aceptado';
  exception when insufficient_privilege then null;
  end;
  -- Aunque tiene moto, no acepta su propio pedido.
  begin
    update public.pedidos set estado = 'aceptado', conductor_id = '00000000-0000-4000-8000-00000000000a'
      where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Ana aceptó su propio pedido';
  exception when check_violation or insufficient_privilege then null;
  end;
end $$;

-- Caro (sin moto) ve los pedidos que buscan, pero no acepta ni cancela.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000c"}', true);
do $$
begin
  if (select count(*) from public.pedidos) <> 2 then
    raise exception 'Caro no ve los pedidos que buscan';
  end if;
  begin
    update public.pedidos set estado = 'aceptado', conductor_id = '00000000-0000-4000-8000-00000000000c'
      where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Caro aceptó un pedido sin tener moto';
  exception when check_violation then null;
  end;
  begin
    update public.pedidos set estado = 'cancelado' where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Caro canceló un pedido ajeno';
  exception when check_violation or insufficient_privilege then null;
  end;
end $$;

-- Beto (con moto) acepta el primero, no puede aceptarlo a nombre de otro, y lo termina.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  begin
    update public.pedidos set estado = 'aceptado', conductor_id = '00000000-0000-4000-8000-00000000000c'
      where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Beto anotó a Caro como conductora';
  exception when check_violation or insufficient_privilege then null;
  end;
  update public.pedidos set estado = 'aceptado', conductor_id = '00000000-0000-4000-8000-00000000000b'
    where id = '00000000-0000-4000-8000-0000000000d1';
  if not found then raise exception 'Beto no pudo aceptar el pedido'; end if;
  begin
    update public.pedidos set precio_ofrecido = 1 where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Beto cambió el precio del pedido';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ya aceptado: Caro deja de verlo, Ana no lo cancela, nadie más lo termina.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000c"}', true);
do $$
begin
  if exists (select 1 from public.pedidos where id = '00000000-0000-4000-8000-0000000000d1') then
    raise exception 'Caro ve un pedido aceptado entre otras personas';
  end if;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
do $$
begin
  begin
    update public.pedidos set estado = 'cancelado', conductor_id = null
      where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Ana canceló un pedido ya aceptado';
  exception when check_violation then null;
  end;
  begin
    update public.pedidos set estado = 'terminado' where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'Ana terminó un pedido que no lleva';
  exception when check_violation then null;
  end;
  -- El segundo sí lo cancela.
  update public.pedidos set estado = 'cancelado' where id = '00000000-0000-4000-8000-0000000000d2';
  if not found then raise exception 'Ana no pudo cancelar su pedido'; end if;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  update public.pedidos set estado = 'terminado' where id = '00000000-0000-4000-8000-0000000000d1';
  if not found then raise exception 'Beto no pudo terminar el pedido'; end if;
  if exists (select 1 from public.pedidos where id = '00000000-0000-4000-8000-0000000000d2') then
    raise exception 'Beto ve un pedido cancelado ajeno';
  end if;
end $$;

reset role;
select 'Pedidos: todo bien' as resultado;

rollback;
