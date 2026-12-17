-- Como postgres en desarrollo. Códigos explícitos: nextval no se revierte.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Auckland';
do $$
declare
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  usuario uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  persona uuid;
  n integer := 0;
  pide text := json_build_object('sub',usuario,'session_id',usuario,'role','authenticated')::text;
  modera text := json_build_object('sub',admin,'session_id',admin,'role','authenticated')::text;
  empresa uuid := gen_random_uuid();
  pieza uuid := gen_random_uuid();
  segunda uuid := gen_random_uuid();
  foto text := usuario||'/'||gen_random_uuid()||'.webp';
  nueva text := usuario||'/'||gen_random_uuid()||'.jpg';
  ficha jsonb := jsonb_build_object('id',empresa,'ciudad','Rosario','provincia','Santa Fe',
    'categoria','talleres','cobertura','nacional','zonas',array[]::text[]);
  datos jsonb := jsonb_build_object('marca','Taller','texto','Corregido','fin',hoy,'fotos',array[foto,nueva],
    'emprendimiento',ficha,'estado','activo','solicitante',admin);
  aviso uuid;
  razon text;
  fila jsonb;
begin
  foreach persona in array array[usuario,admin] loop
    n := n+1;
    insert into auth.users(id,email,aud,role) values(persona,persona||'@example.com','authenticated','authenticated');
    insert into privado.nacimientos(persona_id,fecha) values(persona,'1990-01-01');
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values(persona,privado.version_exigida(),'192.0.2.1','Prueba','Prueba');
    insert into auth.sessions(id,user_id) values(persona,persona);
    insert into privado.sesiones_verificadas(sesion_id,persona_id) values(persona,persona);
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
      values(persona,'Prueba Ads','7464400'||n,'113431240'||n,1,now(),'Rosario');
  end loop;
  insert into privado.administradores_promociones values (admin);
  insert into storage.objects(bucket_id,name,metadata) values
    ('ads',foto,'{"mimetype":"image/webp","size":500}'),('ads',nueva,'{"mimetype":"image/jpeg","size":500}');
  insert into privado.emprendimientos(id,propietario,estado,nombre,categoria,cobertura,zonas)
    values (empresa,usuario,'pendiente','Ruta','otros','nacional','{}');
  insert into privado.anuncios(id,solicitante,estado,marca,texto,fotos,emprendimiento_id,codigo)
    values (pieza,usuario,'pendiente','Ruta','Oferta',array[foto],empresa,'MTYA-ADS-FFFFF1');
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',usuario,'role','authenticated')::text,true);
  begin perform public.avisos_ads(); raise exception 'Sin sesión';
  exception when insufficient_privilege then null; end;
  begin perform public.mis_estadisticas_ads(); raise exception 'Sin sesión';
  exception when insufficient_privilege then null; end;
  begin perform public.banco_anuncios(true); raise exception 'Sin sesión';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',pide,true);
  begin perform public.rechazar_anuncio(pieza,'Motivo'); raise exception 'Rechazo propio';
  exception when insufficient_privilege then null; end;
  begin perform public.aprobar_anuncio(pieza,1); raise exception 'Aprobación propia';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',modera,true);
  begin perform public.gestionar_anuncio(pieza,'rechazar'); raise exception 'Rechazo anterior';
  exception when invalid_parameter_value then null; end;
  foreach razon in array array[null,'',E'\t   \n',' abcd ',repeat('x',501)] loop
    begin perform public.rechazar_anuncio(pieza,razon,1); raise exception 'Motivo inválido';
    exception when invalid_parameter_value then null; end;
  end loop;
  perform public.rechazar_anuncio(pieza,E'  Fotos\n',1);
  begin perform public.reenviar_anuncio(pieza,datos,1); raise exception 'Reenvío ajeno';
  exception when insufficient_privilege then null; end;
  assert public.banco_anuncios(true) = '[]'::jsonb;
  assert public.avisos_ads() = '[]'::jsonb;
  perform set_config('request.jwt.claims',pide,true);
  assert public.banco_anuncios(true)->0 @> '{"version":1,"motivo":"Fotos","puede_editar_ficha":true}';
  fila := public.avisos_ads()->0;
  assert fila = jsonb_build_object('id',fila->'id','anuncio',pieza,'codigo','MTYA-ADS-FFFFF1',
    'tipo','rechazado','motivo','Fotos','fecha',fila->'fecha','leido',false);
  aviso := (fila->>'id')::uuid;
  perform set_config('request.jwt.claims',modera,true);
  perform public.leer_aviso_ads(aviso);
  perform set_config('request.jwt.claims',pide,true);
  assert public.avisos_ads()->0->>'leido' = 'false';
  perform public.leer_aviso_ads(aviso);
  perform public.leer_aviso_ads(aviso);
  begin perform public.reenviar_anuncio(pieza,datos,null); raise exception 'Sin versión';
  exception when serialization_failure then null; end;
  begin perform public.reenviar_anuncio(pieza,datos || '{"fotos":["ajena.jpg"]}',1); raise exception 'Archivo ajeno';
  exception when invalid_parameter_value then null; end;
  begin perform public.reenviar_anuncio(pieza,datos || '{"enlace":"http://example.com"}',1); raise exception 'Enlace inseguro';
  exception when check_violation then null; end;
  perform public.reenviar_anuncio(pieza,datos,1);
  assert public.banco_anuncios(true)->0 @> jsonb_build_object('id',pieza,'solicitante',usuario,'version',2,
    'estado','pendiente','motivo',null,'codigo','MTYA-ADS-FFFFF1','fotos',array[foto,nueva],
    'emprendimiento',jsonb_build_object('id',empresa,'nombre','Taller','estado','pendiente'));
  assert public.avisos_ads()->0 @> '{"leido":true,"motivo":"Fotos"}';
  assert public.mis_estadisticas_ads()->'campanas' = '[]'::jsonb;
  begin perform public.reenviar_anuncio(pieza,datos,2); raise exception 'Reenvío pendiente';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claims',modera,true);
  begin perform public.aprobar_anuncio(pieza,1); raise exception 'Aprobación obsoleta';
  exception when serialization_failure then null; end;
  begin perform public.gestionar_anuncio(pieza,'aprobar'); raise exception 'Aprobación anterior';
  exception when serialization_failure then null; end;
  begin perform public.rechazar_anuncio(pieza,'Motivo'); raise exception 'Sin versión';
  exception when serialization_failure then null; end;
  begin perform public.rechazar_anuncio(pieza,'Motivo',1); raise exception 'Rechazo obsoleto';
  exception when serialization_failure then null; end;
  perform public.aprobar_anuncio(pieza,2);
  perform public.gestionar_anuncio(pieza,'pausar');
  perform public.gestionar_anuncio(pieza,'activar');
  perform public.gestionar_anuncio(pieza,'pausar');
  assert public.mis_estadisticas_ads()->'campanas' = '[]'::jsonb;
  perform set_config('request.jwt.claims',pide,true);
  assert jsonb_array_length(public.avisos_ads()) = 2;
  assert public.avisos_ads() @> '[{"tipo":"aprobado","motivo":null}]';
  assert public.mis_estadisticas_ads()->'campanas' @> '[{"impresiones":0,"alcance":0,"clics":0}]';
  reset role;
  select id into strict aviso from privado.avisos_ads where anuncio = pieza and tipo = 'vencido';
  set local role authenticated;
  perform public.leer_aviso_ads(aviso);
  reset role;
  assert not (select leido from privado.avisos_ads where id = aviso);
  update privado.anuncios set fin = hoy-1 where id = pieza;
  assert not exists (select from privado.avisos_ads where id = aviso);
  insert into privado.anuncios(id,solicitante,estado,marca,texto,fotos,emprendimiento_id,codigo)
    values (segunda,usuario,'pendiente','Taller','Otra','{}',empresa,'MTYA-ADS-FFFFF2');
  update privado.inicio_ads set dia = hoy-60;
  insert into privado.historial_ads(dia,lector,anuncio_id,version,impresiones,clics) values
    (hoy-30,admin,pieza,1,90,40),(hoy-29,admin,pieza,1,3,1),(hoy,admin,pieza,2,4,2),
    (hoy+1,admin,pieza,2,80,50),(hoy,admin,segunda,1,70,40);
  set local role authenticated;
  perform set_config('request.jwt.claims',modera,true);
  perform public.rechazar_anuncio(segunda,repeat('a',500));
  assert public.avisos_ads() = '[]'::jsonb;
  assert public.mis_estadisticas_ads()->'campanas' = '[]'::jsonb;
  perform set_config('request.jwt.claims',pide,true);
  assert public.avisos_ads() @> '[{"tipo":"vencido","leido":false}]';
  assert public.mis_estadisticas_ads() = jsonb_build_object('inicio',hoy-29,'hoy',hoy,
    'campanas',jsonb_build_array(jsonb_build_object('id',pieza,'codigo','MTYA-ADS-FFFFF1',
      'marca','Taller','impresiones',7,'alcance',1,'clics',3)));
  assert public.banco_anuncios(true) @> jsonb_build_array(jsonb_build_object('id',segunda,'puede_editar_ficha',false));
  datos := datos - 'fotos';
  begin perform public.reenviar_anuncio(segunda,datos,1); raise exception 'Edición compartida';
  exception when invalid_parameter_value then null; end;
  datos := datos || jsonb_build_object('emprendimiento',jsonb_build_object('id',empresa));
  begin perform public.reenviar_anuncio(segunda,datos || '{"marca":"Otra"}',1); raise exception 'Cambio de marca';
  exception when invalid_parameter_value then null; end;
  perform public.reenviar_anuncio(segunda,datos,1);
  assert public.banco_anuncios(true) @> '[{"estado":"pendiente","version":2,"emprendimiento":{"estado":"activo","nombre":"Taller"}}]';
  reset role;
  delete from privado.anuncios where id = pieza;
  assert not exists (select from privado.avisos_ads where anuncio = pieza);
end $$;
rollback;
