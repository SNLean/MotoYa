-- Ejecutar en un entorno aislado, después de aplicar la migración.
begin;
set local plpgsql.check_asserts = on;

with cuentas as (
insert into auth.users (id, email, aud, role)
select ('ac000000-0000-4000-8000-00000000000' || n)::uuid,
  'alertas-viales-' || n || '@example.com', 'authenticated', 'authenticated'
from generate_series(1, 3) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions (id, user_id)
select id, id from auth.users where email like 'alertas-viales-%@example.com';
insert into privado.sesiones_verificadas (sesion_id, persona_id)
select id, id from auth.users where email in ('alertas-viales-1@example.com', 'alertas-viales-2@example.com');
insert into public.perfiles (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
select id, 'Prueba Alertas', '8765300' || right(id::text, 1), '876530000' || right(id::text, 1), 1, now()
from auth.users where email like 'alertas-viales-%@example.com';

-- Fechas históricas para probar expiración y el final de la ventana, sin esperas.
insert into public.alertas_viales (autor, tipo, latitud, longitud, creada)
values
  ('ac000000-0000-4000-8000-000000000001', 'control', 0, 0, now() - interval '6 hours'),
  ('ac000000-0000-4000-8000-000000000001', 'robo', 0, 0, now() - interval '24 hours'),
  ('ac000000-0000-4000-8000-000000000001', 'calle', 0, 0, now() - interval '1 minute');

do $$
begin
  assert exists (
    select from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = 'alertas_viales' and 'vence' = any(attnames)
  );
  if exists (select from pg_extension where extname = 'pg_cron') then
    assert exists (select from cron.job where jobname = 'purgar-alertas-viales'
      and schedule = '*/15 * * * *' and active);
  end if;
end $$;

set local role anon;
do $$
begin
  assert not has_table_privilege('public.alertas_viales', 'SELECT');
  assert not has_any_column_privilege('public.alertas_viales', 'INSERT');
end $$;

set local role authenticated;
do $$
declare
  a uuid := 'ac000000-0000-4000-8000-000000000001';
  b uuid := 'ac000000-0000-4000-8000-000000000002';
  c uuid := 'ac000000-0000-4000-8000-000000000003';
  alerta public.alertas_viales%rowtype;
  columna text;
  valor record;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'session_id', c)::text, true);
  assert not exists (select from public.alertas_viales);
  begin
    insert into public.alertas_viales (tipo, latitud, longitud) values ('control', 0, 0);
    raise exception 'Se permitió publicar sin verificación';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'session_id', a)::text, true);
  assert (select count(*) = 1 from public.alertas_viales), 'Las alertas caducadas deben quedar ocultas';

  for columna in select unnest(array['id', 'autor', 'creada', 'vence']) loop
    assert not has_column_privilege('public.alertas_viales', columna, 'INSERT');
  end loop;
  assert not has_any_column_privilege('public.alertas_viales', 'UPDATE');
  for valor in select * from (values
    ('otro', 0::double precision, 0::double precision),
    ('control', 90.1, 0), ('control', 0, -180.1), ('control', 'NaN', 'Infinity')
  ) as datos(tipo, latitud, longitud) loop
    begin
      insert into public.alertas_viales (tipo, latitud, longitud)
      values (valor.tipo, valor.latitud, valor.longitud);
      raise exception 'Se permitió una alerta inválida: %', valor;
    exception when check_violation then null;
    end;
  end loop;

  insert into public.alertas_viales (tipo, latitud, longitud)
  values ('robo', -90, 180) returning * into alerta;
  assert alerta.id is not null and alerta.autor = a;
  assert alerta.creada >= transaction_timestamp() and alerta.creada <= clock_timestamp();
  assert alerta.vence - alerta.creada = interval '24 hours';
  insert into public.alertas_viales (tipo, latitud, longitud)
  values ('control', 90, -180) returning * into alerta;
  assert alerta.vence - alerta.creada = interval '6 hours';
  insert into public.alertas_viales (tipo, latitud, longitud)
  values ('calle', 0, 0), ('accidente', 0, 0), ('cierre', 0, 0);

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'session_id', b)::text, true);
  assert (select count(*) = 6 from public.alertas_viales);
  delete from public.alertas_viales where id = alerta.id;
  assert not found;
  insert into public.alertas_viales (tipo, latitud, longitud) values ('control', 1, 1);
  insert into public.bloqueos (de, hacia) values (b, a);
  assert (select count(*) = 1 and bool_and(autor = b) from public.alertas_viales);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'session_id', a)::text, true);
  assert (select count(*) = 6 and bool_and(autor = a) from public.alertas_viales);
  begin
    insert into public.alertas_viales (tipo, latitud, longitud) values ('control', 2, 2);
    raise exception 'Se permitió un duplicado';
  exception when unique_violation then null;
  end;
  delete from public.alertas_viales where id = alerta.id;
  assert found;
  begin
    insert into public.alertas_viales (tipo, latitud, longitud) values ('control', 2, 2);
    raise exception 'Se permitió eludir la ventana borrando la alerta';
  exception when unique_violation then null;
  end;
end $$;
reset role;

-- La misma operación que ejecuta pg_cron debe purgar únicamente las vencidas.
do $$
declare
  borradas integer;
begin
  delete from public.alertas_viales where vence <= statement_timestamp();
  get diagnostics borradas = row_count;
  assert borradas = 2;
  assert (select count(*) = 6 from public.alertas_viales);
end $$;
rollback;
