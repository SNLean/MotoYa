-- Solo como postgres en desarrollo. Objetos simulados, sin llamadas al servicio Storage.
begin;
set local plpgsql.check_asserts = on;

do $$
declare
  codigo_inicial text;
  usuario uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  lector uuid := gen_random_uuid();
  persona uuid;
  n integer := 0;
  pide text := json_build_object('sub',usuario,'session_id',usuario,'role','authenticated')::text;
  modera text := json_build_object('sub',admin,'session_id',admin,'role','authenticated')::text;
  lee text := json_build_object('sub',lector,'session_id',lector,'role','authenticated')::text;
  foto text := usuario||'/'||gen_random_uuid()||'.jpg';
  ajena text := usuario||'/'||gen_random_uuid()||'.jpg';
  logo text := admin||'/'||gen_random_uuid()||'.png';
  video text := admin||'/'||gen_random_uuid()||'.mp4';
  otra text := admin||'/'||gen_random_uuid()||'.webp';
  datos jsonb := jsonb_build_object('marca','Ruta','texto','Oferta','fotos',array[foto]);
  cambios jsonb := jsonb_build_object('marca','Norte','texto','Nuevo','ciudad','Salta',
    'provincia','Salta','inicio','2020-01-01','fin','2099-12-31','enlace','https://example.com',
    'logo',logo,'video',video,'fotos',array[otra,foto]);
  pieza uuid;
  rechazo uuid;
begin
  foreach persona in array array[usuario,admin,lector] loop
    n := n + 1;
    insert into auth.users(id,email,aud,role) values (persona,persona||'@example.com','authenticated','authenticated');
    insert into privado.nacimientos(persona_id,fecha) values (persona,date '1990-01-01');
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values (persona,privado.version_exigida(),'192.0.2.1','Prueba','Prueba');
    insert into auth.sessions(id,user_id) values (persona,persona);
    insert into privado.sesiones_verificadas(sesion_id,persona_id) values (persona,persona);
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
      values (persona,'Prueba Edición '||n,'7643210'||n,'764321000'||n,1,now(),'Salta');
  end loop;
  insert into privado.administradores_promociones values (admin);
  set local role authenticated;
  perform set_config('request.jwt.claims',pide,true);
  insert into storage.objects(bucket_id,name,metadata) values
    ('ads',foto,'{"mimetype":"image/jpeg","size":500}'),
    ('ads',ajena,'{"mimetype":"image/jpeg","size":500}');
  pieza := public.guardar_anuncio(datos);
  rechazo := public.guardar_anuncio(datos || jsonb_build_object('fotos',array[ajena]));
  select a->>'codigo' into codigo_inicial from jsonb_array_elements(public.banco_anuncios()) a
    where a->>'id' = pieza::text;
  assert codigo_inicial ~ '^MTYA-ADS-[0-9A-Z]{6}$';
  assert (select count(distinct a->>'codigo') from jsonb_array_elements(public.banco_anuncios()) a) = 2;
  perform set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true);
  begin perform public.editar_anuncio(pieza,datos,1); raise exception 'Sin sesión verificada';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',modera,true);
  begin perform public.editar_anuncio(pieza,datos,1); raise exception 'Pendiente';
  exception when invalid_parameter_value then null; end;
  perform public.rechazar_anuncio(rechazo,'Corregir texto');
  begin perform public.editar_anuncio(rechazo,datos,1); raise exception 'Rechazado';
  exception when invalid_parameter_value then null; end;
  perform public.gestionar_anuncio(pieza,'aprobar');
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',pieza,'version',1));
  perform set_config('request.jwt.claims',pide,true);
  begin perform public.editar_anuncio(pieza,datos,1); raise exception 'Solicitante sin permisos';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',modera,true);
  begin perform public.editar_anuncio(pieza,datos || jsonb_build_object('logo',ajena),1);
    raise exception 'Archivo de otra solicitud';
  exception when invalid_parameter_value then null; end;
  begin perform public.editar_anuncio(pieza,datos || '{"enlace":"http://example.com"}',1);
    raise exception 'Enlace inseguro';
  exception when check_violation then null; end;
  begin perform public.editar_anuncio(pieza,cambios,1); raise exception 'Carga inexistente';
  exception when invalid_parameter_value then null; end;
  insert into storage.objects(bucket_id,name,metadata) values
    ('ads',logo,'{"mimetype":"image/png","size":500}'),
    ('ads',otra,'{"mimetype":"image/webp","size":500}'),
    ('ads',video,'{"mimetype":"video/mp4","size":500}');
  begin perform public.editar_anuncio(pieza,cambios || jsonb_build_object('logo',video),1);
    raise exception 'Video como logo';
  exception when invalid_parameter_value then null; end;
  -- La pausa y las métricas posteriores a la lectura no invalidan ni se pisan al editar.
  reset role;
  update privado.anuncios set impresiones = 9, alcance = 7, clics = 2 where id = pieza;
  set local role authenticated;
  perform public.gestionar_anuncio(pieza,'pausar');
  perform public.editar_anuncio(pieza,cambios || jsonb_build_object('estado','activo','solicitante',admin),1);
  assert public.banco_anuncios() @> jsonb_build_array(cambios || jsonb_build_object(
    'id',pieza,'codigo',codigo_inicial,'solicitante',usuario,'estado','pausado','version',2,'impresiones',9,'alcance',7,'clics',2));
  begin perform public.editar_anuncio(pieza,datos,1); raise exception 'Versión vencida';
  exception when serialization_failure then null; end;
  begin perform public.editar_anuncio(pieza,datos,null); raise exception 'Versión nula';
  exception when serialization_failure then null; end;
  assert not privado.archivo_anuncio_libre(logo);
  begin perform public.guardar_anuncio(cambios - 'fotos'); raise exception 'Reutilización en otra pieza';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claims',pide,true);
  assert (select count(*) = 3 from storage.objects where bucket_id = 'ads' and name in (logo,video,otra));
  perform set_config('request.jwt.claims',lee,true);
  assert not exists (select from storage.objects where bucket_id = 'ads' and name = video);
  perform set_config('request.jwt.claims',modera,true);
  perform public.gestionar_anuncio(pieza,'activar');
  perform public.editar_anuncio(pieza,cambios || '{"video":null,"fotos":[]}',2);
  assert privado.archivo_anuncio_libre(video) and privado.archivo_anuncio_libre(otra);
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',pieza,'version',3,
    'estado','activo','video',null,'fotos',array[]::text[]));
  perform set_config('request.jwt.claims',lee,true);
  assert exists (select from storage.objects where bucket_id = 'ads' and name = logo);
  reset role;
  insert into privado.bajas(persona_id,limite) values (admin,now()-interval '1 day');
  assert (select count(*) = 2 and bool_and(ruta in (video,otra))
    from public.purgar_cuenta(admin) where bucket = 'ads');
  insert into privado.bajas(persona_id,limite) values (usuario,now()-interval '1 day');
  assert exists (select from public.purgar_cuenta(usuario) where bucket = 'ads' and ruta = logo);
end $$;
rollback;
