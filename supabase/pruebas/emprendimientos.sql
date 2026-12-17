-- Solo como postgres en desarrollo. Incluye el banco previo a la migración.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  usuario uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  otro uuid := gen_random_uuid();
  persona uuid;
  n integer := 0;
  pide text := json_build_object('sub',usuario,'session_id',usuario,'role','authenticated')::text;
  modera text := json_build_object('sub',admin,'session_id',admin,'role','authenticated')::text;
  lee text := json_build_object('sub',otro,'session_id',otro,'role','authenticated')::text;
  datos jsonb := '{"marca":"Ruta","texto":"Oferta"}';
  ficha jsonb := '{"nombre":"Otra","categoria":"talleres","descripcion":"Service",
    "ciudad":"Rosario","provincia":"Santa Fe","cobertura":"local","zonas":["Rosario","Funes"],
    "whatsapp":"+543411234567","instagram":"@ruta","web":"https://example.com"}';
  cambio jsonb;
  pieza uuid;
  segunda uuid;
  directa uuid;
  empresa uuid;
  fila jsonb;
begin
  assert not exists (select from privado.anuncios a left join privado.emprendimientos e
    on (e.id,e.propietario) = (a.emprendimiento_id,a.solicitante)
    where e.id is null or (a.estado in ('activo','pausado') and e.estado <> 'activo'));
  foreach persona in array array[usuario,admin,otro] loop
    n := n + 1;
    insert into auth.users(id,email,aud,role) values (persona,persona||'@example.com','authenticated','authenticated');
    insert into privado.nacimientos(persona_id,fecha) values (persona,date '1990-01-01');
    insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
      values (persona,privado.version_exigida(),'192.0.2.1','Prueba','Prueba');
    insert into auth.sessions(id,user_id) values (persona,persona);
    insert into privado.sesiones_verificadas(sesion_id,persona_id) values (persona,persona);
    insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
      values (persona,'Prueba Ficha '||n,'7623210'||n,'762321000'||n,1,now(),'Rosario');
  end loop;
  insert into privado.administradores_promociones values (admin);
  update auth.users set is_anonymous = true where id = otro;
  set local role authenticated;
  perform set_config('request.jwt.claims',lee,true);
  begin perform public.guardar_anuncio(datos); raise exception 'Cuenta anónima';
  exception when insufficient_privilege then null; end;
  reset role;
  update auth.users set is_anonymous = false where id = otro;
  set local role authenticated;
  perform set_config('request.jwt.claims',pide,true);
  for cambio in select value from jsonb_array_elements('[
    {"zonas":["Córdoba"]},{"zonas":["Rosario","rosario"]},{"zonas":[]},{"zonas":[null]},
    {"provincia":"Inventada"},{"cobertura":"mundial"},{"cobertura":"provincial"},
    {"cobertura":"regional","zonas":["Santa Fe","Funes"]},{"cobertura":"nacional"},
    {"categoria":"autos"},{"instagram":"a/b"},{"web":"http://example.com"},{"whatsapp":"abc"}
  ]') loop
    begin
      perform public.guardar_anuncio(datos || jsonb_build_object('emprendimiento',ficha || cambio));
      raise exception 'Ficha inválida aceptada: %', cambio;
    exception when invalid_parameter_value or check_violation then null; end;
  end loop;
  pieza := public.guardar_anuncio(datos || jsonb_build_object('emprendimiento',ficha ||
    jsonb_build_object('propietario',admin,'estado','activo')));
  fila := public.banco_anuncios()->0;
  assert fila->>'version' = '1' and not fila ?| array['impresiones','alcance','clics'];
  assert fila->>'estado' = 'pendiente' and fila->'emprendimiento' @> jsonb_build_object(
    'propietario',usuario,'nombre','Ruta','estado','pendiente','instagram','ruta','zonas',array['Rosario','Funes']);
  empresa := (fila#>>'{emprendimiento,id}')::uuid;
  datos := datos || jsonb_build_object('emprendimiento',jsonb_build_object('id',empresa));
  perform set_config('request.jwt.claims',lee,true);
  assert public.banco_anuncios() = '[]'::jsonb;
  begin perform public.guardar_anuncio(datos); raise exception 'Ficha ajena';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',modera,true);
  perform public.gestionar_anuncio(pieza,'aprobar');
  perform set_config('request.jwt.claims',pide,true);
  segunda := public.guardar_anuncio(jsonb_set(datos,'{emprendimiento,categoria}','"seguros"'));
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',segunda,'estado','pendiente',
    'emprendimiento',jsonb_build_object('id',empresa,'estado','activo','categoria','talleres')));
  perform set_config('request.jwt.claims',modera,true);
  perform public.rechazar_anuncio(segunda,'Corregir texto');
  perform public.gestionar_anuncio(segunda,'quitar');
  directa := public.guardar_anuncio(datos);
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',directa,'estado','activo',
    'solicitante',usuario,'emprendimiento',jsonb_build_object('id',empresa,'estado','activo')));
  perform public.editar_anuncio(pieza,jsonb_set(datos,'{emprendimiento}',ficha ||
    jsonb_build_object('id',empresa,'cobertura','regional','zonas',array['Santa Fe','Córdoba'])),1);
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',pieza,'version',2,
    'emprendimiento',jsonb_build_object('id',empresa,'cobertura','regional')));
  begin perform public.editar_anuncio(directa,datos,1); raise exception 'Edición con ficha desactualizada';
  exception when serialization_failure then null; end;
  directa := public.guardar_anuncio(jsonb_set(datos,'{emprendimiento}',ficha ||
    '{"cobertura":"provincial","zonas":[]}'));
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',directa,
    'emprendimiento',jsonb_build_object('propietario',admin,'estado','activo')));
  perform set_config('request.jwt.claims',pide,true);
  segunda := public.guardar_anuncio(jsonb_set(datos,'{emprendimiento}',ficha ||
    '{"cobertura":"nacional","zonas":[]}'));
  perform set_config('request.jwt.claims',modera,true);
  perform public.rechazar_anuncio(segunda,'Corregir texto');
  assert public.banco_anuncios() @> jsonb_build_array(jsonb_build_object('id',segunda,
    'emprendimiento',jsonb_build_object('estado','rechazado')));
  reset role;
  insert into privado.bajas(persona_id,limite) values (usuario,now()-interval '1 day');
  perform public.purgar_cuenta(usuario);
  assert not exists (select from privado.emprendimientos where propietario = usuario);
  assert not exists (select from privado.anuncios where solicitante = usuario);
  assert exists (select from privado.anuncios where id = directa);
end $$;
rollback;
