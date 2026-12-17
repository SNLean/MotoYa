-- Como postgres en desarrollo. No consumir códigos de la secuencia del banco.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Auckland';
do $$
declare
  hoy date := (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  gestor uuid := gen_random_uuid();
  usuario uuid := gen_random_uuid();
  persona uuid;
  n integer := 0;
  admin text := json_build_object('sub',gestor,'session_id',gestor,'role','authenticated')::text;
  lee text := json_build_object('sub',usuario,'session_id',usuario,'role','authenticated')::text;
  ficha uuid := gen_random_uuid();
  banco uuid := gen_random_uuid();
  vacia uuid := gen_random_uuid();
  tercera uuid := gen_random_uuid();
  rival uuid := gen_random_uuid();
  otra_ficha uuid := gen_random_uuid();
  prueba uuid;
  pieza uuid;
  informe jsonb;
  brazo text;
  purga text;
  semilla double precision;
  explora boolean;
begin
  delete from privado.historial_ads;
  update privado.promociones set activa = false;
  update privado.anuncios set estado = 'pausado' where estado = 'activo';
  delete from privado.pruebas_ads;
  foreach persona in array array[gestor,usuario] loop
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
    values (ficha,gestor,'activo','Taller','talleres','nacional','{}'),
           (otra_ficha,gestor,'activo','Otro','talleres','nacional','{}');
  insert into privado.anuncios(id,solicitante,estado,marca,texto,fotos,emprendimiento_id,codigo)
    values (banco,gestor,'activo','Taller','Primera','{}',ficha,'MTYA-ADS-FFFFFA'),
           (vacia,gestor,'pausado','Taller','Otra','{}',ficha,'MTYA-ADS-FFFFFB'),
           (tercera,gestor,'activo','Taller','Nueva','{}',ficha,'MTYA-ADS-FFFFFC'),
           (rival,gestor,'activo','Otro','Rival','{}',otra_ficha,'MTYA-ADS-FFFFFD');
  update privado.anuncios set enlace='https://example.com' where id in (banco,rival,vacia);
  set local role authenticated;
  perform set_config('request.jwt.claims',lee,true);
  begin perform public.iniciar_prueba_ads(banco,vacia); raise exception 'Alta sin admin';
  exception when insufficient_privilege then null; end;
  begin perform public.finalizar_prueba_ads(null); raise exception 'Cierre sin admin';
  exception when insufficient_privilege then null; end;
  begin perform public.pruebas_ads(); raise exception 'Lectura sin admin';
  exception when insufficient_privilege then null; end;
  assert public.elegir_promocion(array[tercera,rival],null)->>'id'=banco::text;
  perform set_config('request.jwt.claims',admin,true);
  foreach pieza in array array[banco,vacia,tercera,rival,null::uuid] loop
    begin perform public.iniciar_prueba_ads(banco,pieza); raise exception 'Par inválido: %',pieza;
    exception when invalid_parameter_value then null; end;
  end loop;
  perform public.gestionar_anuncio(vacia,'activar');
  reset role;
  update privado.anuncios set fin=hoy-1 where id=vacia;
  begin perform public.iniciar_prueba_ads(banco,vacia); raise exception 'Vencido';
  exception when invalid_parameter_value then null; end;
  update privado.anuncios set fin=hoy where id=vacia;
  update privado.anuncios set enlace='https://example.com' where id=tercera;
  prueba := public.iniciar_prueba_ads(banco,vacia);
  assert (select limite = (hoy+1)::timestamp at time zone 'America/Argentina/Buenos_Aires'
    from privado.pruebas_ads where id=prueba);
  begin perform public.iniciar_prueba_ads(tercera,banco); raise exception 'Dos pruebas por ficha';
  exception when invalid_parameter_value then null; end;

  perform set_config('request.jwt.claims',lee,true);
  perform public.registrar_promocion(banco,true);
  perform set_config('request.jwt.claims',admin,true);
  informe := public.pruebas_ads()->0;
  assert informe->>'id'=prueba::text and informe->>'estado'='activa' and informe->>'fin' is null;
  assert informe->'a' @> '{"impresiones":0,"clics":0,"alcance":0,"codigo":"MTYA-ADS-FFFFFA","version":1}';
  delete from privado.asignaciones_promociones where lector=usuario; -- simular día nuevo
  set local role authenticated;
  perform set_config('request.jwt.claims',lee,true);
  pieza := (public.elegir_promocion(array[rival],null)->>'id')::uuid;
  assert pieza in (banco,vacia);
  perform public.registrar_promocion(pieza,false);
  perform public.registrar_promocion(pieza,true);
  perform public.registrar_promocion(pieza,true);
  assert public.elegir_promocion(array[rival],null) is null, 'Dos seguidas';
  assert public.elegir_promocion(null,null)->>'id'=rival::text;
  assert public.elegir_promocion(array[pieza],null) is null, 'Cambió de brazo por exclusión';
  assert public.elegir_promocion(null,null)->>'id'=pieza::text;
  perform public.registrar_promocion(pieza,false);
  perform public.ocultar_promocion(pieza);
  reset role;
  delete from privado.asignaciones_promociones s where s.lector=auth.uid();
  assert public.elegir_promocion(array[rival],null) is null, 'Cambió de brazo tras ocultar';
  delete from privado.promociones_ocultas o where o.lector=auth.uid();
  assert public.elegir_promocion(array[rival],null)->>'id'=pieza::text;
  perform set_config('request.jwt.claims',admin,true);
  perform public.finalizar_prueba_ads(prueba);
  perform set_config('request.jwt.claims',lee,true);
  perform public.registrar_promocion(pieza,true);
  perform set_config('request.jwt.claims',admin,true);
  informe := public.pruebas_ads()->0;
  brazo := case when pieza=banco then 'a' else 'b' end;
  assert informe->>'estado'='finalizada' and informe->>'fin' is not null;
  assert informe->brazo @> '{"impresiones":2,"clics":1,"alcance":1}';
  assert informe->(case brazo when 'a' then 'b' else 'a' end) @> '{"impresiones":0,"clics":0,"alcance":0}';
  assert position(usuario::text in informe::text)=0;

  perform public.iniciar_prueba_ads(banco,vacia);
  perform public.gestionar_anuncio(vacia,'pausar');
  perform public.gestionar_anuncio(vacia,'activar');
  assert public.pruebas_ads()#>>'{0,estado}'='interrumpida';
  perform public.iniciar_prueba_ads(banco,vacia);
  perform public.editar_anuncio(banco,'{"marca":"Taller","texto":"Editada","enlace":"https://example.com"}',1);
  assert public.pruebas_ads()#>>'{0,estado}'='interrumpida';
  perform public.iniciar_prueba_ads(banco,vacia);
  update privado.anuncios set version=version+1 where id=vacia;
  assert public.pruebas_ads()#>>'{0,estado}'='interrumpida';
  prueba := public.iniciar_prueba_ads(banco,vacia);
  update privado.pruebas_ads set inicio=statement_timestamp()-interval '2 days',
    limite=statement_timestamp()-interval '1 day' where id=prueba;
  assert public.pruebas_ads() @> jsonb_build_array(jsonb_build_object('id',prueba,'estado','interrumpida'));
  perform public.iniciar_prueba_ads(banco,vacia);
  perform public.gestionar_anuncio(vacia,'quitar');
  assert public.pruebas_ads()#>>'{0,estado}'='interrumpida';
  assert public.pruebas_ads()#>>'{0,b,codigo}'='MTYA-ADS-FFFFFB';

  -- Sólo la versión vigente en las últimas siete fechas tiene muestra válida.
  delete from privado.historial_ads;
  delete from privado.asignaciones_promociones where lector=usuario;
  insert into privado.historial_ads(dia,lector,anuncio_id,version,impresiones,clics)
    values(hoy,usuario,banco,2,30,8),(hoy,usuario,tercera,1,29,29),
          (hoy-7,usuario,tercera,1,100,100),(hoy,usuario,banco,1,500,0);
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(null,null)->>'id'=rival::text,'CTR desplazó otra ficha';
  foreach explora in array array[true,false] loop
    -- Reproducir ambas ramas sin depender de frecuencias aleatorias.
    for i in 0..100 loop
      semilla := i/100.0;
      perform setseed(semilla);
      exit when (random()<0.2)=explora;
    end loop;
    delete from privado.asignaciones_promociones s where s.lector=auth.uid();
    perform setseed(semilla);
    assert public.elegir_promocion(array[rival],null)->>'id' =
      (case when explora then tercera else banco end)::text;
  end loop;
  -- Con muestra en ambas, el prior suaviza el 8/30 por debajo del 22/100.
  update privado.historial_ads set impresiones=100,clics=22 where dia=hoy and anuncio_id=tercera;
  delete from privado.asignaciones_promociones where lector=usuario;
  perform setseed(semilla);
  assert public.elegir_promocion(array[rival],null)->>'id'=tercera::text;
  -- La versión anterior no diluye el resultado actual.
  update privado.historial_ads set clics=10 where dia=hoy and anuncio_id=tercera;
  delete from privado.asignaciones_promociones where lector=usuario;
  perform setseed(semilla);
  assert public.elegir_promocion(array[rival],null)->>'id'=banco::text;
  select command into strict purga from cron.job where jobname='purgar-pruebas-ads';
  update privado.pruebas_ads set inicio=(hoy-89+time '12:00') at time zone 'America/Argentina/Buenos_Aires' where manual;
  execute purga;
  assert exists(select from privado.resultados_ads);
  update privado.pruebas_ads set inicio=(hoy-90+time '12:00') at time zone 'America/Argentina/Buenos_Aires' where manual;
  execute purga;
  assert not exists(select from privado.resultados_ads);
  assert exists(select from privado.pruebas_ads);
end $$;
rollback;
