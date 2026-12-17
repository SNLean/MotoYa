-- Solo como postgres en desarrollo. No escribe archivos en el servicio Storage.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Auckland';

with cuentas as (
  insert into auth.users(id,email,aud,role)
  select ('ad000000-0000-4000-8000-00000000000'||n)::uuid,
    'banco-'||n||'@example.com','authenticated','authenticated'
  from generate_series(1,4) n returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
  select id,id from auth.users where id::text like 'ad000000-0000-4000-8000-00000000000_';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
  select id,user_id from auth.sessions where id::text like 'ad000000-0000-4000-8000-00000000000_';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
  select id,'Prueba Banco '||right(id::text,1),'7654321'||right(id::text,1),
    '765432100'||right(id::text,1),1,now(),' Rosario , Santa Fe'
  from auth.users where id::text like 'ad000000-0000-4000-8000-00000000000_';

do $$
<<prueba>>
declare
  lector uuid := 'ad000000-0000-4000-8000-000000000001';
  usuario uuid := 'ad000000-0000-4000-8000-000000000002';
  autor uuid := 'ad000000-0000-4000-8000-000000000003';
  admin uuid := 'ad000000-0000-4000-8000-000000000004';
  lee text := json_build_object('sub',lector,'session_id',lector,'role','authenticated')::text;
  pide text := json_build_object('sub',usuario,'session_id',usuario,'role','authenticated')::text;
  modera text := json_build_object('sub',admin,'session_id',admin,'role','authenticated')::text;
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  foto text := usuario::text||'/'||gen_random_uuid()::text||'.webp';
  datos jsonb := jsonb_build_object('marca','Ruta','texto','Oferta','ciudad','rosario',
    'provincia',null,'inicio',hoy,'fin',hoy,'logo',null,'fotos',array[foto],'video',null,
    'enlace','https://example.com/oferta');
  solicitud uuid;
  otro uuid;
  rechazo uuid;
  accion text;
begin
  update privado.promociones set activa = false;
  update privado.anuncios set estado = 'pausado';
  insert into privado.administradores_promociones values (admin);
  insert into public.publicaciones(id,autor_id,texto) values (autor,autor,'Original');
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true);
  begin perform public.guardar_anuncio('{"marca":"X","texto":"Y"}'); raise exception 'Alta sin sesión';
  exception when insufficient_privilege then null; end;
  begin perform public.banco_anuncios(); raise exception 'Lectura sin sesión';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',lee,true);
  begin insert into storage.objects(bucket_id,name) values ('ads',foto); raise exception 'Carpeta ajena';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',pide,true);
  begin insert into storage.objects(bucket_id,name) values ('ads',usuario::text||'/x.jpg'); raise exception 'Ruta inválida';
  exception when insufficient_privilege then null; end;
  insert into storage.objects(bucket_id,name,metadata)
    values ('ads',foto,'{"mimetype":"image/webp","size":500}');
  begin perform public.guardar_anuncio(datos || '{"enlace":"javascript:alert(1)"}'); raise exception 'Enlace inseguro';
  exception when check_violation then null; end;
  begin perform public.guardar_anuncio(datos || jsonb_build_object('fin',hoy-1)); raise exception 'Rango inverso';
  exception when check_violation then null; end;
  solicitud := public.guardar_anuncio(datos || jsonb_build_object('estado','activo','solicitante',admin));
  assert jsonb_array_length(public.banco_anuncios()) = 1;
  assert (public.banco_anuncios()->0) - array['codigo','emprendimiento','version','motivo','puede_editar_ficha'] = (datos || jsonb_build_object('id',solicitud,
    'estado','pendiente','solicitante',usuario)), 'La cuenta solo debe ver sus piezas sin métricas internas';
  assert exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  assert not privado.archivo_anuncio_libre(foto);
  foreach accion in array array['aprobar','rechazar','activar','pausar','quitar'] loop
    begin perform public.gestionar_anuncio(solicitud,accion); raise exception 'Moderación sin permiso';
    exception when insufficient_privilege then null; end;
  end loop;
  rechazo := public.guardar_anuncio('{"marca":"Otra","texto":"Prueba","fotos":null}');
  perform set_config('request.jwt.claims',lee,true);
  assert public.banco_anuncios() = '[]'::jsonb;
  assert public.elegir_promocion(null,null) is null;
  assert not exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  begin perform public.guardar_anuncio(datos); raise exception 'Archivo ajeno';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claims',modera,true);
  assert exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  perform public.rechazar_anuncio(rechazo,'Corregir texto');
  begin perform public.gestionar_anuncio(rechazo,'activar'); raise exception 'Se activó un rechazo';
  exception when invalid_parameter_value then null; end;
  perform public.gestionar_anuncio(solicitud,'aprobar');
  perform public.gestionar_anuncio(solicitud,'pausar');
  perform public.guardar_anuncio(jsonb_build_object('marca','Futura','texto','X','inicio',hoy+1));
  perform public.guardar_anuncio(jsonb_build_object('marca','Pasada','texto','X','fin',hoy-1));
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(null,null) is null;
  assert not exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  perform set_config('request.jwt.claims',modera,true);
  perform public.gestionar_anuncio(solicitud,'activar');
  otro := public.guardar_anuncio('{"marca":"Centro","texto":"X","ciudad":"Salta","fotos":"","inicio":"","fin":null,
    "emprendimiento":{"ciudad":"Salta","provincia":"Salta","categoria":"repuestos","cobertura":"nacional","zonas":[]}}');
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',otro,'estado','activo'),
    jsonb_build_object('id',rechazo,'estado','rechazado'));
  perform set_config('request.jwt.claims',lee,true);
  assert exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  assert public.elegir_promocion(array[solicitud,otro],null) is null;
  assert public.elegir_promocion(null,null) = jsonb_build_object('id',solicitud,'marca','Ruta',
    'anuncio',datos || jsonb_build_object('id',solicitud)), 'Contrato o prioridad local';
  perform public.registrar_promocion(solicitud,false);
  perform public.registrar_promocion(solicitud,true);
  perform public.registrar_promocion(solicitud,true);
  perform set_config('request.jwt.claims',modera,true);
  perform public.configurar_promocion(autor,'RUTA',true);
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(array[otro],null) is null, 'Repitió marca entre orígenes';
  assert public.elegir_promocion(null,null)->>'id' = otro::text;
  assert public.elegir_promocion(null,null) = jsonb_build_object('id',autor,'marca','RUTA');
  assert public.elegir_promocion(null,null)->>'id' = otro::text;
  assert public.elegir_promocion(null,null) is null, 'Superó el cupo compartido';
  perform set_config('request.jwt.claims',modera,true);
  perform public.gestionar_anuncio(otro,'quitar');
  perform public.quitar_promocion(autor);
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(null,null) is null, 'Quitar devolvió cupo';
  reset role;
  update privado.asignaciones_promociones s set dia = dia-1 where s.lector = prueba.lector;
  insert into public.bloqueos(de,hacia) values (usuario,lector);
  set local role authenticated;
  assert public.elegir_promocion(null,null) is null;
  assert not exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  reset role;
  delete from public.bloqueos where de = usuario and hacia = lector;
  set local role authenticated;
  assert public.elegir_promocion(null,null)->>'id' = solicitud::text;
  reset role;
  insert into privado.bajas(persona_id,limite) values (usuario,now()-interval '1 day');
  set local role authenticated;
  perform public.registrar_promocion(solicitud,true);
  assert not exists (select from storage.objects where bucket_id = 'ads' and name = foto);
  perform set_config('request.jwt.claims',modera,true);
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',solicitud,
    'impresiones',1,'alcance',1,'clics',1));
  reset role;
  assert exists (select from public.purgar_cuenta(usuario) where bucket = 'ads' and ruta = foto);
end $$;
rollback;
