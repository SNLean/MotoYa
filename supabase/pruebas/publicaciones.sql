-- Prueba de la RLS de publicaciones, me_gusta y comentarios (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea dos cuentas de mentira (Ana y Beto) dentro de una
-- transacción, actúa como cada una y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Publicaciones: todo bien».

begin;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'ana.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'beto.prueba@example.com', 'authenticated', 'authenticated');

-- Una sesión por cuenta, ya con el código del mail puesto (supabase/schemas/codigo_de_ingreso.sql).
insert into auth.sessions (id, user_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';
insert into privado.sesiones_verificadas (sesion_id, persona_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';

insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222', 1, now());

-- Sin sesión no se ve nada.
set local role anon;
do $$
begin
  perform 1 from public.publicaciones;
  raise exception 'anon pudo leer publicaciones';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana publica y pone «me gusta» a lo suyo.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);

insert into public.publicaciones (id, autor_id, texto) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000a', 'Hola, comunidad');
insert into public.me_gusta (publicacion_id, persona_id) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000a');

do $$
begin
  begin
    insert into public.publicaciones (autor_id, texto) values
      ('00000000-0000-4000-8000-00000000000b', 'Escrito por Ana a nombre de Beto');
    raise exception 'Ana publicó en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.comentarios (publicacion_id, autor_id, texto) values
      ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000b', 'Falso');
    raise exception 'Ana comentó en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.me_gusta (publicacion_id, persona_id) values
      ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000b');
    raise exception 'Ana puso un me gusta en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.publicaciones (autor_id, texto) values
      ('00000000-0000-4000-8000-00000000000a', '   ');
    raise exception 'se publicó una publicación vacía';
  exception when check_violation then null;
  end;
end $$;

-- Beto ve lo de Ana, comenta, comparte y pone «me gusta».
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);

insert into public.comentarios (publicacion_id, autor_id, texto) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000b', 'Buenísimo');
insert into public.publicaciones (id, autor_id, repost_de) values
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-00000000000b',
   '00000000-0000-4000-8000-0000000000e1');
insert into public.me_gusta (publicacion_id, persona_id) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000b');

do $$
begin
  if (select count(*) from public.publicaciones) <> 2 then
    raise exception 'Beto no ve todas las publicaciones';
  end if;
  if (select count(*) from public.me_gusta) <> 2 then
    raise exception 'Beto no ve todos los me gusta';
  end if;
  -- Compartir un repost no vale: va a la original.
  begin
    insert into public.publicaciones (autor_id, repost_de) values
      ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000e2');
    raise exception 'se guardó un repost de un repost';
  exception when check_violation then null;
  end;
  -- No saca el «me gusta» de Ana.
  delete from public.me_gusta where persona_id = '00000000-0000-4000-8000-00000000000a';
  if found then raise exception 'Beto sacó el me gusta de Ana'; end if;
  -- Nadie edita ni borra publicaciones o comentarios.
  begin
    update public.publicaciones set texto = 'Editado' where id = '00000000-0000-4000-8000-0000000000e1';
    raise exception 'Beto editó una publicación';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.publicaciones where id = '00000000-0000-4000-8000-0000000000e1';
    raise exception 'Beto borró una publicación';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.comentarios;
    raise exception 'Beto borró un comentario';
  exception when insufficient_privilege then null;
  end;
  -- Saca el suyo.
  delete from public.me_gusta where persona_id = '00000000-0000-4000-8000-00000000000b';
  if not found then raise exception 'Beto no pudo sacar su me gusta'; end if;
end $$;

reset role;
select 'Publicaciones: todo bien' as resultado;

rollback;
