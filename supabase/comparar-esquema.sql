-- Solo catálogo; comparar con una base de referencia en la misma versión de PostgreSQL.
-- No incluye datos de cuentas, claves ni cuerpos de funciones en la salida.
with tablas as (
  select c.oid, n.nspname||'.'||c.relname as nombre, c.relrowsecurity, c.relforcerowsecurity, c.relreplident
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','privado') and c.relkind in ('r','p')
), funciones as (
  select p.*, n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')' as nombre
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','privado') and p.proname <> 'rls_auto_enable'
), roles as (
  select unnest(array['anon','authenticated','service_role']) as rol
), objetos(k,v) as (
  select 'tabla:'||nombre, concat_ws('|',relrowsecurity,relforcerowsecurity,relreplident) from tablas
  union all
  select 'col:'||t.nombre||'.'||a.attname, concat_ws('|',format_type(a.atttypid,a.atttypmod),a.attnotnull,
    a.attidentity,a.attgenerated,pg_get_expr(d.adbin,d.adrelid))
  from tablas t join pg_attribute a on a.attrelid=t.oid
    left join pg_attrdef d on d.adrelid=t.oid and d.adnum=a.attnum
  where a.attnum>0 and not a.attisdropped
  union all
  select 'restriccion:'||t.nombre||':'||c.conname, pg_get_constraintdef(c.oid)
    from tablas t join pg_constraint c on c.conrelid=t.oid
  union all
  select 'indice:'||t.nombre||':'||i.indexrelid::regclass,pg_get_indexdef(i.indexrelid)
    from tablas t join pg_index i on i.indrelid=t.oid
  union all
  select 'politica:'||schemaname||'.'||tablename||':'||policyname,concat_ws('|',permissive,roles,cmd,qual,with_check)
    from pg_policies where schemaname in ('public','privado','storage')
  union all
  select 'trigger:'||tgrelid::regclass||':'||tgname,pg_get_triggerdef(oid)||tgenabled::text
    from pg_trigger where not tgisinternal and (tgrelid in (select oid from tablas) or tgfoid in (select oid from funciones))
  union all
  select 'funcion:'||nombre,pg_get_functiondef(oid) from funciones
  union all
  select 'ejecutar:'||nombre,string_agg(rol,',' order by rol)
    from funciones cross join roles where has_function_privilege(rol,oid,'EXECUTE') group by nombre
  union all
  select 'permisos:'||nombre||':'||rol,string_agg(perm,',' order by perm)
    from tablas cross join roles cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','REFERENCES','TRIGGER','TRUNCATE']) perm
    where has_table_privilege(rol,oid,perm) group by nombre,rol
  union all
  select 'columnas:'||t.nombre||':'||rol||':'||perm,string_agg(a.attname,',' order by a.attname)
    from tablas t join pg_attribute a on a.attrelid=t.oid cross join roles
    cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) perm
    where a.attnum>0 and not a.attisdropped and has_column_privilege(rol,t.oid,a.attnum,perm)
    group by t.nombre,rol,perm
  union all
  select 'realtime:'||schemaname||'.'||tablename,pubname from pg_publication_tables where pubname='supabase_realtime'
  union all
  select 'bucket:'||id,concat_ws('|',public,file_size_limit,allowed_mime_types) from storage.buckets
)
select json_object_agg(k,md5(replace(v,chr(13),'')) order by k) as firmas from objetos;
