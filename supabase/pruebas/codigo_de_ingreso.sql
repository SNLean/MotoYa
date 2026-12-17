-- Prueba del código por mail para ingresar (decisión docs/decisiones/0029).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea tres cuentas de mentira dentro de una transacción y termina
-- con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Código por mail: todo bien».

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

-- Ana tiene dos sesiones (a1 y a2); Beto y Caro, una cada uno. Ninguna puso el código.
insert into auth.sessions (id, user_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-00000000000c');

insert into public.perfiles
  (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222', 1, now());

-- Nadie con sesión puede generar códigos: solo la función mandar-codigo, con la clave secreta.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a",'
  '"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a1"}', true);
do $$
begin
  perform public.nuevo_codigo_de_ingreso('00000000-0000-4000-8000-00000000000a',
    '00000000-0000-4000-8000-0000000000a1');
  raise exception 'Ana pudo generar su propio código';
exception when insufficient_privilege then null;
end $$;

-- Sin el código, Ana no ve ni su perfil, no publica y no abre chats.
do $$
begin
  if public.mi_sesion_esta_verificada() then raise exception 'a1 figura verificada'; end if;
  if exists (select 1 from public.perfiles) then raise exception 'Sin código, Ana ve perfiles'; end if;
  if exists (select 1 from public.perfiles_publicos) then
    raise exception 'Sin código, Ana ve perfiles públicos';
  end if;
  begin
    insert into public.publicaciones (autor_id, texto)
    values ('00000000-0000-4000-8000-00000000000a', 'Hola');
    raise exception 'Sin código, Ana pudo publicar';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.abrir_chat_directo('00000000-0000-4000-8000-00000000000b');
    raise exception 'Sin código, Ana pudo abrir un chat';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.gastar_pedido_de_ruta();
    raise exception 'Sin código, Ana pudo pedir una ruta';
  exception when insufficient_privilege then null;
  end;
  if public.verificar_codigo_de_ingreso('123456') <> 'sin-codigo' then
    raise exception 'Sin código pedido no dijo sin-codigo';
  end if;
end $$;
reset role;

-- La función mandar-codigo le genera uno a la sesión a1 (acá, como dueña de la base).
select set_config('prueba.codigo_ana', public.nuevo_codigo_de_ingreso(
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1'), true);

do $$
begin
  if current_setting('prueba.codigo_ana') !~ '^[0-9]{6}$' then
    raise exception 'El código no tiene 6 cifras';
  end if;
  if exists (select 1 from privado.codigos_de_ingreso
             where hash = current_setting('prueba.codigo_ana')) then
    raise exception 'El código quedó guardado sin hash';
  end if;
end $$;

-- Desde otra sesión (a2) el código de a1 no sirve.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a",'
  '"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a2"}', true);
do $$
begin
  if public.verificar_codigo_de_ingreso(current_setting('prueba.codigo_ana')) <> 'sin-codigo' then
    raise exception 'El código de a1 sirvió en a2';
  end if;
end $$;

-- En a1: uno equivocado, después el bueno. Ahí Ana ve su perfil, pero a2 sigue sin ver nada.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a",'
  '"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a1"}', true);
do $$
declare
  bueno text := current_setting('prueba.codigo_ana');
  malo text := lpad(((bueno::int + 1) % 1000000)::text, 6, '0');
begin
  if public.verificar_codigo_de_ingreso(malo) <> 'incorrecto' then
    raise exception 'Un código equivocado no dijo incorrecto';
  end if;
  if public.verificar_codigo_de_ingreso(bueno) <> 'ok' then
    raise exception 'El código bueno no anduvo';
  end if;
  if not public.mi_sesion_esta_verificada() then raise exception 'a1 no quedó verificada'; end if;
  if not exists (select 1 from public.perfiles) then raise exception 'Con código, Ana no ve su perfil'; end if;
  if public.verificar_codigo_de_ingreso(bueno) <> 'sin-codigo' then
    raise exception 'El código se pudo usar dos veces';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a",'
  '"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a2"}', true);
do $$
begin
  if exists (select 1 from public.perfiles) then raise exception 'a2 ve datos sin su código'; end if;
end $$;
do $$
begin
  perform 1 from privado.sesiones_verificadas;
  raise exception 'Ana pudo leer las sesiones verificadas';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Beto: 5 intentos y se acaba, aunque después ponga el bueno.
select set_config('prueba.codigo_beto', public.nuevo_codigo_de_ingreso(
  '00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000b1'), true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b",'
  '"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000b1"}', true);
do $$
declare
  bueno text := current_setting('prueba.codigo_beto');
  malo text := lpad(((bueno::int + 1) % 1000000)::text, 6, '0');
begin
  for i in 1..4 loop
    if public.verificar_codigo_de_ingreso(malo) <> 'incorrecto' then
      raise exception 'El intento % no dijo incorrecto', i;
    end if;
  end loop;
  if public.verificar_codigo_de_ingreso(malo) <> 'sin-intentos' then
    raise exception 'El quinto intento no cortó';
  end if;
  if public.verificar_codigo_de_ingreso(bueno) <> 'sin-intentos' then
    raise exception 'Después de 5 intentos el bueno igual anduvo';
  end if;
end $$;
reset role;

-- Un código vencido no sirve; pedir otro reemplaza al anterior.
select set_config('prueba.codigo_beto', public.nuevo_codigo_de_ingreso(
  '00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000b1'), true);
update privado.codigos_de_ingreso set vence_en = now() - interval '1 second'
where persona_id = '00000000-0000-4000-8000-00000000000b';
set local role authenticated;
do $$
begin
  if public.verificar_codigo_de_ingreso(current_setting('prueba.codigo_beto')) <> 'vencido' then
    raise exception 'Un código vencido no dijo vencido';
  end if;
end $$;
reset role;

-- Caro: hasta 5 códigos por hora; el sexto no se genera.
do $$
begin
  for i in 1..5 loop
    if public.nuevo_codigo_de_ingreso('00000000-0000-4000-8000-00000000000c',
         '00000000-0000-4000-8000-0000000000c1') is null then
      raise exception 'El código % de Caro no se generó', i;
    end if;
  end loop;
  if public.nuevo_codigo_de_ingreso('00000000-0000-4000-8000-00000000000c',
       '00000000-0000-4000-8000-0000000000c1') is not null then
    raise exception 'Caro pudo pedir más de 5 códigos en una hora';
  end if;
end $$;

select 'Código por mail: todo bien' as resultado;

rollback;
