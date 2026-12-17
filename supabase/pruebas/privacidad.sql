-- Solo en una base de prueba aislada. Simula las cabeceras de PostgREST.
begin;
do $$
declare
  yo uuid := gen_random_uuid();
  clave uuid;
  limite date := ((now() at time zone 'America/Argentina/Buenos_Aires')::date - interval '18 years')::date;
begin
  set local role anon;
  perform set_config('request.headers','{"x-forwarded-for":"198.51.100.2"}',true);
  begin
    perform public.preparar_registro('alta@example.com',limite,1::smallint,'Modelo','SO');
    assert false, 'aceptó IP del cliente';
  exception when raise_exception then null; end;
  perform set_config('request.headers','{"cf-connecting-ip":"2001:db8::1","x-forwarded-for":"198.51.100.2"}',true);
  begin
    perform public.preparar_registro('alta@example.com',limite+1,1::smallint,'Modelo','SO');
    assert false, 'aceptó a un menor';
  exception when raise_exception then null; end;
  clave := public.preparar_registro('alta@example.com',limite,1::smallint,'Modelo','SO');
  reset role;
  begin
    insert into auth.users(id,email,raw_app_meta_data) values (yo,'alta@example.com','{"provider":"email"}');
    assert false, 'alta directa';
  exception when raise_exception then null; end;
  insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
    values (yo,'alta@example.com','{"provider":"email"}',
      jsonb_build_object('registro',jsonb_build_object('terminos',jsonb_build_object('comprobante',clave))));
  assert not exists (select from privado.altas_pendientes where comprobante = clave);
  assert exists (select from privado.consentimientos where persona_id = yo and version = 1
    and ip = '2001:db8::1' and modelo = 'Modelo' and sistema = 'SO' and aceptado_en = statement_timestamp());
  assert exists (select from privado.nacimientos where persona_id = yo and fecha = limite);

  yo := gen_random_uuid();
  insert into auth.users(id,email) values (yo,'privacidad@example.com');
  insert into auth.sessions(id,user_id) values (yo,yo);
  perform set_config('request.jwt.claims',json_build_object('sub',yo,'session_id',yo)::text,true);
  set local role authenticated;
  begin
    perform public.mi_privacidad();
    assert false, 'sin código';
  exception when insufficient_privilege then null; end;
  reset role;
  insert into privado.sesiones_verificadas(sesion_id,persona_id) values (yo,yo);
  set local role authenticated;
  assert public.mi_sesion_esta_verificada() and not privado.sesion_verificada();
  begin
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
      values (yo,'Prueba Privada','82345671','1155554444',1,now());
    assert false, 'perfil sin validar';
  exception when insufficient_privilege then null; end;
  begin
    perform public.completar_privacidad(limite+1,1::smallint,'Modelo','SO');
    assert false, 'menor con sesión';
  exception when raise_exception then null; end;
  begin
    perform public.completar_privacidad(limite,99::smallint,'Modelo','SO');
    assert false, 'versión inventada';
  exception when raise_exception then null; end;
  perform public.completar_privacidad(limite,1::smallint,'Modelo','SO');
  assert privado.sesion_verificada();
  insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
    values (yo,'Prueba Privada','82345671','1155554444',99,'2000-01-01');
  assert exists (select from public.perfiles where id = yo and terminos_version = 1
    and terminos_aceptados_en = statement_timestamp());
  begin
    perform 1 from privado.consentimientos;
    assert false, 'auditoría visible';
  exception when insufficient_privilege then null; end;
  reset role;
  delete from privado.nacimientos where persona_id = yo;
  set local role authenticated;
  assert (select count(*) = 1 from public.perfiles where id = yo);
  assert public.mi_privacidad() = '{"fecha":true,"aceptar":false,"version":1}'::jsonb;
  assert not privado.sesion_verificada();
  perform public.completar_privacidad(limite,null,null,null);
  assert privado.sesion_verificada();
  reset role;
  -- Versiones ficticias solo dentro de esta prueba con rollback.
  execute 'create or replace function privado.version_vigente() returns smallint
    language sql immutable set search_path = '''' as ''select 2::smallint''';
  set local role authenticated;
  assert not (public.mi_privacidad()->>'aceptar')::boolean and privado.sesion_verificada();
  reset role;
  execute 'create or replace function privado.version_exigida() returns smallint
    language sql immutable set search_path = '''' as ''select 2::smallint''';
  set local role authenticated;
  assert (public.mi_privacidad()->>'aceptar')::boolean and not privado.sesion_verificada();
  perform public.completar_privacidad(null,2::smallint,'Modelo','SO');
  assert privado.sesion_verificada();
  reset role;
  assert (select count(*) = 2 from privado.consentimientos where persona_id = yo);
end $$;
rollback;
