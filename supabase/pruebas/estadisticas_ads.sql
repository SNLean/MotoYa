-- Como postgres en desarrollo. No consumir códigos de la secuencia del banco.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Auckland';
do $$
declare
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  gestor uuid := gen_random_uuid();
  lector uuid := gen_random_uuid();
  otro uuid := gen_random_uuid();
  persona uuid;
  n integer := 0;
  admin text := json_build_object('sub',gestor,'session_id',gestor,'role','authenticated')::text;
  lee text := json_build_object('sub',lector,'session_id',lector,'role','authenticated')::text;
  ficha uuid := gen_random_uuid();
  banco uuid := gen_random_uuid();
  muro uuid := gen_random_uuid();
  vacia uuid := gen_random_uuid();
  pendiente uuid := gen_random_uuid();
  informe jsonb;
  pieza jsonb;
  purga text;
begin
  delete from privado.historial_ads;
  update privado.promociones set activa = false;
  update privado.anuncios set estado = 'pausado' where estado = 'activo';
  foreach persona in array array[gestor,lector,otro] loop
    n := n+1;
    insert into auth.users(id,email,aud,role) values(persona,persona::text||'@example.com','authenticated','authenticated');
    insert into privado.nacimientos(persona_id,fecha) values(persona,'1990-01-01');
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values(persona,privado.version_exigida(),'192.0.2.1','Prueba','Prueba');
    insert into auth.sessions(id,user_id) values(persona,persona);
    insert into privado.sesiones_verificadas(sesion_id,persona_id) values(persona,persona);
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
      values(persona,'Prueba Ads','7464200'||n,'113431230'||n,1,now(),'Rosario, Santa Fe');
  end loop;
  insert into privado.administradores_promociones values (gestor);
  insert into privado.emprendimientos(id,propietario,estado,nombre,categoria,cobertura,zonas)
    values (ficha,gestor,'activo','Taller','talleres','nacional','{}');
  insert into privado.anuncios(id,solicitante,estado,marca,texto,fotos,emprendimiento_id,codigo)
    values (banco,gestor,'activo','Taller','Primera','{}',ficha,'MTYA-ADS-FFFFFA'),
           (vacia,gestor,'pausado','Taller','Otra','{}',ficha,'MTYA-ADS-FFFFFB'),
           (pendiente,gestor,'pendiente','Taller','Nueva','{}',ficha,'MTYA-ADS-FFFFFC');
  insert into public.publicaciones(id,autor_id,texto) values (muro,gestor,'Original');
  insert into privado.promociones(publicacion_id,marca,activa) values(muro,'Muro',true);
  update privado.inicio_ads set dia = hoy;
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',gestor,'role','authenticated')::text,true);
  begin perform public.estadisticas_ads(null,null); raise exception 'Sin sesión verificada';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',lee,true);
  begin perform public.estadisticas_ads(null,null); raise exception 'Sin ser administrador';
  exception when insufficient_privilege then null; end;
  perform public.registrar_promocion(banco,true);
  assert public.elegir_promocion(array[muro],null)->>'id' = banco::text;
  perform set_config('request.jwt.claims',admin,true);
  informe := public.estadisticas_ads(hoy-365,null);
  assert informe->>'inicio' = hoy::text and informe->>'hoy' = hoy::text;
  assert jsonb_array_length(informe->'diario') = 1 and informe#>>'{total,impresiones}' = '0';
  assert informe->'campanas' @> jsonb_build_array(jsonb_build_object('id',vacia,'activa',false,
    'impresiones',0,'alcance',0,'clics',0,'diario','[]'::jsonb));
  assert not informe->'campanas' @> jsonb_build_array(jsonb_build_object('id',pendiente));
  perform public.gestionar_anuncio(banco,'pausar');
  perform set_config('request.jwt.claims',lee,true);
  perform public.registrar_promocion(banco,true);
  reset role;
  assert not exists(select from privado.historial_ads);
  update privado.anuncios set version=2,texto='Segunda',estado='activo' where id=banco;
  set local role authenticated;
  perform public.registrar_promocion(banco,false);
  perform public.registrar_promocion(banco,false);
  perform public.registrar_promocion(banco,true);
  perform public.registrar_promocion(banco,true);
  assert public.elegir_promocion(null,null)->>'id' = muro::text;
  perform public.registrar_promocion(muro,true);
  assert public.elegir_promocion(null,null)->>'id' = banco::text;
  perform public.registrar_promocion(banco,false);
  perform set_config('request.jwt.claims',admin,true);
  informe := public.estadisticas_ads(null,null);
  assert informe->'total' = '{"impresiones":3,"alcance":1,"clics":2}'::jsonb;
  assert informe->'campanas' @> jsonb_build_array(jsonb_build_object('id',muro,'origen','muro',
    'version',1,'impresiones',1,'alcance',1,'clics',1));
  select x into strict pieza from jsonb_array_elements(informe->'campanas') x where x->>'id'=banco::text;
  assert pieza @> '{"version":2,"origen":"banco","texto":"Segunda","codigo":"MTYA-ADS-FFFFFA",
    "impresiones":2,"alcance":1,"clics":1}'::jsonb;
  assert pieza->'diario' = jsonb_build_array(
    jsonb_build_object('dia',hoy,'version',1,'impresiones',1,'alcance',1,'clics',1),
    jsonb_build_object('dia',hoy,'version',2,'impresiones',1,'alcance',1,'clics',0));
  assert position(lector::text in informe::text)=0 and position(gestor::text in informe::text)=0;
  reset role;
  update privado.inicio_ads set dia = hoy-120;
  insert into privado.historial_ads(dia,lector,anuncio_id,version,impresiones,clics)
    values(hoy-1,lector,banco,1,2,1),(hoy-1,otro,banco,1,1,0),
      (hoy-89,otro,banco,1,1,0),(hoy-90,otro,banco,1,1,1);
  informe := public.estadisticas_ads(hoy-1,hoy);
  assert informe->'total' = '{"impresiones":6,"alcance":2,"clics":3}'::jsonb;
  assert informe#>>'{diario,0,alcance}' = '2' and informe#>>'{diario,1,alcance}' = '1';
  assert informe->'campanas' @> jsonb_build_array(jsonb_build_object('id',banco,'alcance',2,'impresiones',5));
  informe := public.estadisticas_ads(null,hoy-1);
  assert jsonb_array_length(informe->'diario')=30 and informe#>>'{diario,0,dia}'=(hoy-30)::text;
  assert informe#>>'{total,impresiones}'='3';
  informe := public.estadisticas_ads(hoy-120,null);
  assert informe->>'inicio'=(hoy-89)::text and jsonb_array_length(informe->'diario')=90;
  assert informe#>>'{total,impresiones}'='7';
  begin perform public.estadisticas_ads(hoy,hoy-1); raise exception 'Rango invertido';
  exception when invalid_parameter_value then null; end;
  select command into strict purga from cron.job
    where jobname='purgar-historial-ads' and username=current_user and active;
  execute purga;
  assert (select min(dia)=hoy-89 from privado.historial_ads);
  delete from public.perfiles where id=otro;
  assert not exists(select from privado.historial_ads h where h.lector=otro);
  perform public.quitar_promocion(muro);
  perform public.gestionar_anuncio(banco,'quitar');
  assert not exists(select from privado.historial_ads);
end $$;
rollback;
