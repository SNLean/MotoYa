-- Prueba de la RLS de publicaciones, me_gusta y comentarios (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea dos cuentas de mentira (Ana y Beto) dentro de una
-- transacción, actúa como cada una y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Publicaciones: todo bien».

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
declare
  recorrido jsonb := '{"tipo":"planificada","distanciaMetros":1000,"duracionSegundos":120,
    "puntos":[{"latitude":-34,"longitude":-58},{"latitude":-34.01,"longitude":-58}],
    "paradas":[{"nombre":"A","coordenada":{"latitude":-34,"longitude":-58}},
               {"nombre":"B","coordenada":{"latitude":-34.01,"longitude":-58}}]}';
  foto text[] := array[auth.uid()::text || '/' || gen_random_uuid()::text || '.jpg'];
  original uuid;
  con_foto uuid;
  regla text;
begin
  insert into public.publicaciones(autor_id,texto,fotos) values(auth.uid(),'Solo foto',foto) returning id into con_foto;
  insert into public.publicaciones(autor_id,texto,ruta) values(auth.uid(),'Solo ruta',recorrido) returning id into original;
  insert into public.publicaciones(autor_id,texto,repost_de) values(auth.uid(),'Solo texto',original);
  begin
    insert into public.publicaciones(autor_id,texto,fotos,ruta) values(auth.uid(),'Mixta',foto,recorrido);
    raise exception 'Aceptó ruta y fotos';
  exception when check_violation then
    get stacked diagnostics regla = constraint_name;
    if regla <> 'ruta_o_fotos' then raise; end if;
  end;
  begin
    insert into public.publicaciones(autor_id,texto,fotos,repost_de) values(auth.uid(),'Cita',foto,original);
    raise exception 'Aceptó fotos en una cita de ruta';
  exception when check_violation then null;
  end;
  delete from public.publicaciones where id in (original,con_foto);
end $$;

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
  if (select count(*) from public.publicaciones where id in
      ('00000000-0000-4000-8000-0000000000e1','00000000-0000-4000-8000-0000000000e2')) <> 2 then
    raise exception 'Beto no ve todas las publicaciones';
  end if;
  if (select count(*) from public.me_gusta where publicacion_id = '00000000-0000-4000-8000-0000000000e1') <> 2 then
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
  -- Beto no puede borrar la publicación de Ana: RLS filtra las filas ajenas.
  begin
    update public.publicaciones set texto = 'Editado' where id = '00000000-0000-4000-8000-0000000000e1';
    raise exception 'Beto editó una publicación';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.publicaciones where id = '00000000-0000-4000-8000-0000000000e1';
    if found then raise exception 'Beto borró una publicación'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.comentarios where publicacion_id = '00000000-0000-4000-8000-0000000000e1';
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
