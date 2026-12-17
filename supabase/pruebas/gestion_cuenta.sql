-- SQL Editor, solo en prueba. La transacción no envía mail ni toca la API de Storage.
begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  s uuid := gen_random_uuid();
  correo text := a::text || '@example.invalid';
  clave text;
  ticket uuid := gen_random_uuid();
begin
  assert not has_function_privilege('anon','public.estado_de_cuenta()', 'execute');
  assert not has_function_privilege('authenticated','public.gestionar_cuenta(text,text,text)', 'execute');
  assert not has_function_privilege('authenticated','public.purgar_cuenta(uuid)', 'execute');
  assert not has_function_privilege('anon','public.tomar_purga(uuid)', 'execute');
  assert public.gestionar_cuenta(correo,'eliminar',null) is null;
  insert into auth.users(id,email,aud,role) values
    (a,correo,'authenticated','authenticated'), (b,b::text || '@example.invalid','authenticated','authenticated');
  assert public.gestionar_cuenta(correo,'eliminar',null) is null;
  update auth.users set email_confirmed_at = now() where id in (a,b);
  insert into auth.sessions(id,user_id) values (s,a),(gen_random_uuid(),a);
  insert into privado.sesiones_verificadas(sesion_id,persona_id) values (s,a);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',s)::text,true);
  assert privado.cuenta_activa(a) and public.estado_de_cuenta() is null;
  assert public.mi_sesion_esta_verificada();
  assert public.gestionar_cuenta(correo,'recuperar',null) is null;
  clave := public.gestionar_cuenta(correo,'desactivar',null);
  assert clave ~ '^[0-9]{6}$';
  assert public.gestionar_cuenta(correo,'eliminar',null) is null;
  assert public.gestionar_cuenta(correo,'eliminar',clave) is null;
  for i in 1..4 loop
    assert public.gestionar_cuenta(correo,'desactivar','incorrecto') is null;
  end loop;
  assert public.gestionar_cuenta(correo,'desactivar',clave) is null;
  delete from privado.envios_cuenta where persona_id = a;
  clave := public.gestionar_cuenta(correo,'desactivar',null);
  update privado.codigos_cuenta set vence = now() where persona_id = a;
  assert public.gestionar_cuenta(correo,'desactivar',clave) is null;
  delete from privado.envios_cuenta where persona_id = a;
  clave := public.gestionar_cuenta(correo,'desactivar',null);
  assert public.gestionar_cuenta(correo,'desactivar',clave) = a::text;
  assert not privado.cuenta_activa(a) and not public.mi_sesion_esta_verificada();
  assert public.estado_de_cuenta()::timestamptz between now() + interval '359 days' and now() + interval '361 days';
  assert not exists (select from auth.sessions where user_id = a);
  perform public.purgar_cuenta(a);
  assert exists (select from auth.users where id = a);
  insert into auth.sessions(id,user_id) values (s,a);
  assert public.nuevo_codigo_de_ingreso(a,s) is null;
  delete from privado.envios_cuenta where persona_id = a;
  clave := public.gestionar_cuenta(correo,'recuperar',null);
  assert public.gestionar_cuenta(correo,'recuperar',clave) = a::text;
  assert public.gestionar_cuenta(correo,'recuperar',clave) is null;
  assert privado.cuenta_activa(a) and public.estado_de_cuenta() is null;
  assert not exists (select from auth.sessions where user_id = a);

  if to_regclass('privado.consentimientos') is not null then
    insert into privado.consentimientos(persona_id,version,historico) values (a,1,true),(b,1,true);
  end if;
  insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
    values (a,'Ana Prueba','11111111','1111111111',1,now()), (b,'Beto Prueba','22222222','2222222222',1,now());
  insert into public.pedidos(tipo,solicitante_id,origen,destino,precio_ofrecido,estado,conductor_id)
    values ('viaje',b,'X','Y',100,'aceptado',a), ('viaje',b,'X','Y',100,'terminado',a);
  delete from privado.envios_cuenta where persona_id = a;
  clave := public.gestionar_cuenta(correo,'eliminar',null);
  assert public.gestionar_cuenta(correo,'eliminar',clave) = a::text;
  assert not privado.cuenta_activa(a);
  -- Metadatos ficticios, sin subir archivos: revertir solo esta subtransacción.
  begin
    insert into storage.objects(bucket_id,name) values
      ('fotos-articulos',a::text || '/foto.jpg'), ('historias',a::text || '/video.mp4'),
      ('fotos-articulos',b::text || '/ajena.jpg');
    assert (select count(*) from public.purgar_cuenta(a)) = 2;
    assert exists (select from auth.users where id = a);
    raise exception using errcode = 'Z0001';
  exception when sqlstate 'Z0001' then null;
  end;
  perform public.purgar_cuenta(a);
  assert not exists (select from auth.users where id = a);
  assert not privado.cuenta_activa(a);
  assert exists (select from public.pedidos where solicitante_id=b and conductor_id is null and estado='cancelado');
  assert exists (select from public.pedidos where solicitante_id=b and conductor_id is null and estado='terminado');
  insert into privado.bajas values (b,now(),now(),ticket);
  assert public.gestionar_cuenta(b::text || '@example.invalid','recuperar',null) is null;
  assert public.tomar_purga(ticket) = b;
  assert public.tomar_purga(ticket) is null;
  perform privado.purgar_cuentas_vencidas();
  assert exists (select from auth.users where id = b);
  update privado.bajas set ultimo_intento = null where persona_id = b;
  perform privado.purgar_cuentas_vencidas();
  assert not exists (select from auth.users where id = b);
end;
$$;
rollback;
