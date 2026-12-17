-- Ejecutar en desarrollo con rollback. No depende de anuncios reales.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  lector uuid := gen_random_uuid();
  gestor uuid := gen_random_uuid();
  persona uuid;
  admin text := json_build_object('sub',gestor,'session_id',gestor,'role','authenticated')::text;
  lee text := json_build_object('sub',lector,'session_id',lector,'role','authenticated')::text;
  pieza uuid;
  otra uuid;
  tercera uuid;
  ficha uuid;
  datos jsonb := '{"marca":"Taller Sur","texto":"Service de motos","ciudad":"Rosario","provincia":"Santa Fe",
    "emprendimiento":{"nombre":"Taller Sur","descripcion":"Mecánica de motos","categoria":"talleres",
    "ciudad":"Rosario","provincia":"Santa Fe","cobertura":"local","zonas":["Rosario","Pérez"]}}';
begin
  assert privado.cubre_ads('nacional',null,null,null,null);
  assert privado.cubre_ads('local','Santa Fe',array['Pérez'],'perez','santa fe');
  assert not privado.cubre_ads('local','Santa Fe',array['Rosario'],'rosario',null);
  assert not privado.cubre_ads('local','Santa Fe',array['Rosario'],'rosario','cordoba');
  assert privado.cubre_ads('provincial','Córdoba','{}',null,'cordoba');
  assert privado.cubre_ads('regional',null,array['CABA','Córdoba'],null,'cordoba');
  assert not privado.cubre_ads('regional',null,array['CABA','Córdoba'],null,'salta');
  assert privado.zona_ads('Capital Federal') = 'caba';
  update privado.promociones set activa = false;
  update privado.anuncios set estado = 'pausado';
  foreach persona in array array[lector,gestor] loop
    insert into auth.users(id,email,aud,role) values(persona,persona::text||'@example.com','authenticated','authenticated');
    insert into privado.nacimientos(persona_id,fecha) values(persona,'1990-01-01');
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values(persona,privado.version_exigida(),'192.0.2.1','Prueba','Prueba');
    insert into auth.sessions(id,user_id) values(persona,persona);
    insert into privado.sesiones_verificadas(sesion_id,persona_id) values(persona,persona);
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
      values(persona,'Prueba Ads',case when persona = lector then '76431201' else '76431202' end,
        case when persona = lector then '1134321201' else '1134321202' end,1,now(),'Rosario, Córdoba');
  end loop;
  insert into privado.administradores_promociones values (gestor);
  perform set_config('request.jwt.claims',admin,true);
  pieza := public.guardar_anuncio(datos);
  select emprendimiento_id into ficha from privado.anuncios where id = pieza;
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(null,null) is null, 'Ciudad homónima de otra provincia';
  begin
    perform public.ocultar_promocion(pieza);
    raise exception 'Se ocultó sin reserva';
  exception when insufficient_privilege then null; end;
  update public.perfiles set ciudad = 'PEREZ, Santa Fe' where id = lector;
  assert public.elegir_promocion(null,null)->>'id' = pieza::text, 'Falta localidad secundaria';
  perform public.ocultar_promocion(pieza);
  perform public.ocultar_promocion(pieza);
  delete from privado.asignaciones_promociones where autor = gestor;
  assert public.elegir_promocion(null,null) is null, 'Reapareció la pieza oculta';
  perform set_config('request.jwt.claims',admin,true);
  otra := public.guardar_anuncio(jsonb_set(datos,'{emprendimiento,id}',to_jsonb(ficha)));
  tercera := public.guardar_anuncio(jsonb_set(datos,'{emprendimiento,id}',to_jsonb(ficha)));
  perform set_config('request.jwt.claims',lee,true);
  assert public.elegir_promocion(array[tercera],null)->>'id' = otra::text;
  assert public.elegir_promocion(null,null) is null, 'Repitió emprendimiento';
  perform set_config('request.jwt.claims',admin,true);
  perform public.gestionar_anuncio(pieza,'quitar');
  assert not exists(select from privado.promociones_ocultas where anuncio_id = pieza);
end $$;
rollback;
