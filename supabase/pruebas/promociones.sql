-- Sólo en base de prueba, como postgres. Todo se revierte.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Auckland';

with cuentas as (
  insert into auth.users(id,email,aud,role)
  select ('da000000-0000-4000-8000-00000000000'||n)::uuid,
    'promociones-'||n||'@example.com','authenticated','authenticated'
  from generate_series(1,5) n returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
  select id,id from auth.users where id::text like 'da000000-0000-4000-8000-00000000000_';
insert into auth.sessions(id,user_id) values
  ('da000000-0000-4000-8000-000000000006','da000000-0000-4000-8000-000000000001');
insert into privado.sesiones_verificadas(sesion_id,persona_id)
  select id,user_id from auth.sessions where id::text like 'da000000-0000-4000-8000-00000000000_';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en,ciudad)
  select id,'Prueba Promociones '||right(id::text,1),'7654321'||right(id::text,1),
    '765432100'||right(id::text,1),1,now(),
    case right(id::text,1) when '1' then ' Rosario ' when '4' then 'Salta' else 'rosario' end
  from auth.users where id::text like 'da000000-0000-4000-8000-00000000000_';

-- Una política nueva también debe afectar a las RPC, sin duplicarla en su código.
create policy prueba_promociones on public.publicaciones as restrictive for select to authenticated
  using (id::text is distinct from current_setting('prueba.oculta',true));

do $$
declare
  a uuid := 'da000000-0000-4000-8000-000000000001';
  b uuid := 'da000000-0000-4000-8000-000000000002';
  c uuid := 'da000000-0000-4000-8000-000000000003';
  d uuid := 'da000000-0000-4000-8000-000000000004';
  admin uuid := 'da000000-0000-4000-8000-000000000005';
  otra uuid := 'da000000-0000-4000-8000-000000000006';
  b2 uuid := gen_random_uuid();
  cita uuid := gen_random_uuid();
  jwt text := json_build_object('sub',a,'role','authenticated','session_id',a)::text;
  dueno text := json_build_object('sub',admin,'role','authenticated','session_id',admin)::text;
  firma regprocedure;
  tabla regclass;
begin
  foreach firma in array array[
    'public.soy_admin_promociones()','public.administrar_promociones()',
    'public.configurar_promocion(uuid,text,boolean)','public.quitar_promocion(uuid)',
    'public.promociones_visibles()','public.elegir_promocion(uuid[],uuid)',
    'public.registrar_promocion(uuid,boolean)'
  ]::regprocedure[] loop
    assert has_function_privilege('authenticated',firma,'EXECUTE');
    assert not has_function_privilege('anon',firma,'EXECUTE');
    assert not has_function_privilege('service_role',firma,'EXECUTE');
  end loop;
  foreach tabla in array array['privado.administradores_promociones','privado.promociones',
      'privado.asignaciones_promociones']::regclass[] loop
    assert not has_table_privilege('authenticated',tabla,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert not has_table_privilege('anon',tabla,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
  end loop;
  assert not has_schema_privilege('authenticated','privado','CREATE');
  update privado.promociones set activa = false;
  update privado.anuncios set estado = 'pausado' where estado = 'activo';
  insert into privado.administradores_promociones values (admin);
  insert into public.publicaciones(id,autor_id,texto) values
    (a,a,'Propia'),(b,b,'Uno'),(b2,b,'Dos'),(c,c,'Otro local'),(d,d,'Lejos');
  insert into public.publicaciones(id,autor_id,texto,repost_de) values (cita,c,'Cita',b);

  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true);
  begin perform public.soy_admin_promociones(); raise exception 'Aceptó sesión sin verificar';
  exception when insufficient_privilege then null; end;
  begin perform public.elegir_promocion(null,null); raise exception 'Eligió sin verificar';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jwt,true);
  assert not public.soy_admin_promociones();
  begin perform public.configurar_promocion(a,'Fraude',true); raise exception 'Alta sin permiso';
  exception when insufficient_privilege then null; end;
  begin perform public.administrar_promociones(); raise exception 'Filtró estadísticas';
  exception when insufficient_privilege then null; end;
  begin perform public.quitar_promocion(b); raise exception 'Baja sin permiso';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',dueno,true);
  assert public.soy_admin_promociones();
  begin perform public.configurar_promocion(cita,'Cita',true); raise exception 'Aceptó cita' using errcode='22023';
  exception when raise_exception then null; end;
  begin perform public.configurar_promocion(b,'  ',true); raise exception 'Aceptó marca vacía';
  exception when check_violation then null; end;
  perform public.configurar_promocion(a,'Propia',true);
  perform public.configurar_promocion(b,' Taller ',true);
  perform public.configurar_promocion(b2,'Taller',true);
  begin perform public.configurar_promocion(c,'TALLER',true); raise exception 'Duplicó una marca en otra cuenta';
  exception when unique_violation then null; end;
  perform public.configurar_promocion(c,'Centro',false);
  perform public.configurar_promocion(d,'Lejos',true);
  assert public.administrar_promociones() @> jsonb_build_array(jsonb_build_object('id',c,'activa',false));

  perform set_config('request.jwt.claims',jwt,true);
  assert jsonb_array_length(public.promociones_visibles()) = 4;
  assert public.promociones_visibles() @> jsonb_build_array(jsonb_build_object('id',a,'autor',a,'marca','Propia'));
  perform public.registrar_promocion(d,true); -- sin asignación
  assert public.elegir_promocion(array[d],b) is null;
  assert public.elegir_promocion(array[b2],null) = jsonb_build_object('id',b,'marca','Taller');
  assert public.elegir_promocion(array[d],null) is null, 'Repitió una marca tras refrescar';
  perform public.registrar_promocion(b,false);
  perform public.registrar_promocion(b,false);
  perform public.registrar_promocion(b,true);
  perform public.registrar_promocion(b,true);
  perform set_config('request.jwt.claims',dueno,true);
  perform public.configurar_promocion(c,'Centro',true);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',otra)::text,true);
  assert public.elegir_promocion(null,null)->>'id' = c::text, 'Debe rotar al autor menos visto';
  assert public.elegir_promocion(array[b2],c)->>'id' = b::text;
  perform public.registrar_promocion(b,true);
  perform public.registrar_promocion(b,false);
  perform set_config('request.jwt.claims',jwt,true);
  assert public.elegir_promocion(array[d],c) is null, 'Excedió dos por autor entre sesiones';
  perform set_config('request.jwt.claims',dueno,true);
  perform public.configurar_promocion(b,'Taller nuevo',false);
  assert public.administrar_promociones() @> jsonb_build_array(
    jsonb_build_object('id',b,'marca','Taller nuevo','activa',false,'impresiones',2,'alcance',1,'clics',2),
    jsonb_build_object('id',d,'impresiones',0,'alcance',0,'clics',0));
  perform public.quitar_promocion(b);
  assert not public.administrar_promociones() @> jsonb_build_array(jsonb_build_object('id',b));
  perform set_config('request.jwt.claims',jwt,true);
  assert public.elegir_promocion(array[d],c) is null, 'Quitar devolvió cupo';
  reset role;
  assert (select count(*) = 2 from privado.asignaciones_promociones where lector = a and autor = b
    and dia = (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date);
  update privado.asignaciones_promociones set dia = dia-1 where lector = a;
  insert into public.bloqueos(de,hacia) values (b,a),(a,c);
  set local role authenticated;
  perform set_config('prueba.oculta',d::text,true);
  assert public.promociones_visibles() = jsonb_build_array(jsonb_build_object('id',a,'autor',a,'marca','Propia'));
  assert public.elegir_promocion(null,null) is null, 'Ignoró RLS o bloqueo';
  perform set_config('prueba.oculta','',true);
  assert public.elegir_promocion(null,null)->>'id' = d::text;
  reset role;
  assert not exists (select from privado.asignaciones_promociones where lector = a and autor = b);
  insert into privado.bajas(persona_id,limite) values (d,now()+interval '1 day');
  set local role authenticated;
  assert jsonb_array_length(public.promociones_visibles()) = 1;
  assert public.elegir_promocion(null,null) is null;
  perform public.registrar_promocion(d,true);
  perform set_config('request.jwt.claims',dueno,true);
  assert public.administrar_promociones() @> jsonb_build_array(jsonb_build_object('id',d,'impresiones',0,'clics',0));
end $$;
rollback;
