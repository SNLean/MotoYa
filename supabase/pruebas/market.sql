-- Prueba de la RLS de articulos y de las fotos del Market (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea dos cuentas de mentira (Ana y Beto) dentro de una
-- transacción, actúa como cada una y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Market: todo bien».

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

insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222', 1, now());

-- El bucket de fotos es privado y solo acepta JPEG.
do $$
begin
  if not exists (
    select 1 from storage.buckets
    where id = 'fotos-articulos' and not public and allowed_mime_types = array['image/jpeg']
  ) then
    raise exception 'el bucket fotos-articulos no es privado o acepta otros archivos';
  end if;
end $$;

-- Sin sesión no se ve nada.
set local role anon;
do $$
begin
  perform 1 from public.articulos;
  raise exception 'anon pudo leer articulos';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  if exists (select 1 from storage.objects where bucket_id = 'fotos-articulos') then
    raise exception 'anon ve fotos del Market';
  end if;
end $$;
reset role;

-- Ana publica un artículo con una foto de su carpeta.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);

insert into public.articulos
  (id, vendedor_id, titulo, precio, categoria, estado, ubicacion, fotos)
values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a', 'Casco',
   50000, 'Indumentaria', 'Usado', 'Córdoba',
   array['00000000-0000-4000-8000-00000000000a/foto-1.jpg']);

do $$
begin
  -- Fotos de otra carpeta, no.
  begin
    insert into public.articulos (vendedor_id, titulo, precio, categoria, estado, ubicacion, fotos)
    values ('00000000-0000-4000-8000-00000000000a', 'Robado', 1, 'Otros', 'Usado', 'CABA',
            array['00000000-0000-4000-8000-00000000000b/foto-1.jpg']);
    raise exception 'Ana publicó con fotos de la carpeta de Beto';
  exception when check_violation then null;
  end;
  -- Sin fotos, no.
  begin
    insert into public.articulos (vendedor_id, titulo, precio, categoria, estado, ubicacion, fotos)
    values ('00000000-0000-4000-8000-00000000000a', 'Sin fotos', 1, 'Otros', 'Usado', 'CABA',
            array[]::text[]);
    raise exception 'Ana publicó sin fotos';
  exception when check_violation then null;
  end;
  -- En nombre de otra persona, no.
  begin
    insert into public.articulos (vendedor_id, titulo, precio, categoria, estado, ubicacion, fotos)
    values ('00000000-0000-4000-8000-00000000000b', 'Falso', 1, 'Otros', 'Usado', 'CABA',
            array['00000000-0000-4000-8000-00000000000b/foto-1.jpg']);
    raise exception 'Ana publicó en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  -- Subir a la carpeta de otra persona, no.
  begin
    insert into storage.objects (bucket_id, name)
    values ('fotos-articulos', '00000000-0000-4000-8000-00000000000b/foto-x.jpg');
    raise exception 'Ana subió una foto a la carpeta de Beto';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Beto lo ve, pero no lo edita, no lo marca vendido ni lo borra.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  if (select count(*) from public.articulos) <> 1 then
    raise exception 'Beto no ve el artículo de Ana';
  end if;
  update public.articulos set precio = 1 where id = '00000000-0000-4000-8000-0000000000a1';
  if found then raise exception 'Beto editó el artículo de Ana'; end if;
  update public.articulos set vendido_en = now() where id = '00000000-0000-4000-8000-0000000000a1';
  if found then raise exception 'Beto marcó vendido el artículo de Ana'; end if;
  delete from public.articulos where id = '00000000-0000-4000-8000-0000000000a1';
  if found then raise exception 'Beto borró el artículo de Ana'; end if;
end $$;

-- Ana lo marca vendido: ya no se edita, pero se desmarca.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
update public.articulos set vendido_en = '2000-01-01'
  where id = '00000000-0000-4000-8000-0000000000a1';
do $$
begin
  if (select vendido_en from public.articulos where id = '00000000-0000-4000-8000-0000000000a1')
     < now() - interval '1 minute' then
    raise exception 'la hora de venta no la puso la base';
  end if;
  begin
    update public.articulos set precio = 1 where id = '00000000-0000-4000-8000-0000000000a1';
    raise exception 'Ana editó un artículo vendido';
  exception when check_violation then null;
  end;
end $$;
update public.articulos set vendido_en = null where id = '00000000-0000-4000-8000-0000000000a1';

-- Vendido hace más de 10 minutos: Beto ya no lo ve, Ana sí (para borrarlo).
reset role;
alter table public.articulos disable trigger reglas_de_articulo;
update public.articulos set vendido_en = now() - interval '11 minutes'
  where id = '00000000-0000-4000-8000-0000000000a1';
alter table public.articulos enable trigger reglas_de_articulo;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  if exists (select 1 from public.articulos) then
    raise exception 'Beto ve un vendido de hace más de 10 minutos';
  end if;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
do $$
begin
  delete from public.articulos where id = '00000000-0000-4000-8000-0000000000a1';
  if not found then raise exception 'Ana no pudo borrar su vendido'; end if;
end $$;

reset role;
select 'Market: todo bien' as resultado;

rollback;
