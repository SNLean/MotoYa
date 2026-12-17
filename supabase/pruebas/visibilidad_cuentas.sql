-- Base de prueba, como postgres. Simula la baja SIN invalidar el JWT ni borrar
-- la sesión verificada. Ejecutar después de la migración de privacidad.
begin;

with cuentas as (
insert into auth.users(id, email, aud, role)
select ('bd000000-0000-4000-8000-00000000000'||n)::uuid,
  'visibilidad-'||n||'@example.com', 'authenticated', 'authenticated'
from generate_series(1,5) n
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;
insert into auth.sessions(id,user_id)
select id,id from auth.users where id::text like 'bd000000-0000-4000-8000-00000000000_';
insert into privado.sesiones_verificadas(sesion_id,persona_id)
select id,id from auth.sessions where id::text like 'bd000000-0000-4000-8000-00000000000_';
insert into public.perfiles(id,nombre_completo,dni,telefono,terminos_version,terminos_aceptados_en)
select id,'Prueba Visibilidad '||right(id::text,1),'7643210'||right(id::text,1),
  '764321000'||right(id::text,1),1,now() from auth.users
where id::text like 'bd000000-0000-4000-8000-00000000000_';

do $$
declare
  a uuid := 'bd000000-0000-4000-8000-000000000001';
  b uuid := 'bd000000-0000-4000-8000-000000000002';
  c uuid := 'bd000000-0000-4000-8000-000000000003';
  d uuid := 'bd000000-0000-4000-8000-000000000004';
  e uuid := 'bd000000-0000-4000-8000-000000000005';
  directo uuid;
  grupo uuid;
  aviso uuid;
  foto text := b::text||'/visible.jpg';
  vendida text := b::text||'/vendida.jpg';
  jwt_a text := json_build_object('sub',a,'role','authenticated','session_id',a)::text;
  jwt_b text := json_build_object('sub',b,'role','authenticated','session_id',b)::text;
begin
  if has_function_privilege('anon','public.miembros_desactivados()','execute')
    or has_function_privilege('authenticated','privado.crear_grupo(text,uuid[])','execute')
    or has_function_privilege('authenticated','privado.abrir_chat_directo(uuid)','execute')
    or exists (select from pg_index where indrelid = 'public.bloqueos'::regclass
      and indisreplident and pg_get_indexdef(indexrelid,1,true) <> 'evento_id')
    or not exists (select from pg_index where indrelid = 'public.bloqueos'::regclass and indisreplident)
  then raise exception 'Privilegios o identidad Realtime inseguros'; end if;

  insert into public.amistades(persona_a,persona_b) values (a,b),(a,c);
  insert into public.solicitudes_amistad(de_id,para_id) values (d,a);
  insert into public.publicaciones(id,autor_id,texto,fotos)
    values (a,a,'Activa','{}'),(b,b,'Oculta',array[foto]);
  insert into public.publicaciones(id,autor_id,repost_de) values (c,c,b);
  insert into public.me_gusta(publicacion_id,persona_id) values (a,b),(b,a);
  insert into public.comentarios(publicacion_id,autor_id,texto) values (a,b,'Comentario');
  insert into public.guardados(persona_id,publicacion_id) values (a,b);
  select id into strict aviso from public.notificaciones_muro
    where destinatario=a and actor=b and tipo='like';
  insert into storage.objects(bucket_id,name) values ('fotos-articulos',foto),('fotos-articulos',vendida);
  insert into public.articulos(vendedor_id,titulo,precio,categoria,estado,ubicacion,fotos,vendido_en)
    values (b,'Casco',50000,'Indumentaria','Usado','CABA',array[vendida],now()-interval '11 minutes');
  insert into public.alertas_viales(autor,tipo,latitud,longitud) values (b,'calle',-34,-58);
  insert into public.historias(id,autor,tipo,creada)
    values (a,a,'foto',now()),(b,b,'foto',now()),(c,b,'foto',now()-interval '24 hours');
  insert into privado.historias_vistas(historia_id,persona_id,corazon) values (a,b,true);
  insert into privado.historias_exclusiones(autor,persona) values (a,b);

  set local role authenticated;
  perform set_config('request.jwt.claims',jwt_a,true);
  directo := public.abrir_chat_directo(b);
  grupo := public.crear_grupo('Grupo',array[b,c]);
  if not public.historias_permitida(b) or public.historias_permitida(c)
    or not exists (select from storage.objects where name=foto)
    or exists (select from storage.objects where name=vendida)
    or not exists (select from public.notificaciones_muro where id=aviso)
    or not exists (select from public.publicaciones where id=c)
    or exists (select from public.miembros_desactivados())
  then raise exception 'Visibilidad inicial incorrecta'; end if;
  perform set_config('request.jwt.claims',jwt_b,true);
  insert into public.mensajes(chat_id,autor_id,texto) values (directo,b,'Antes'),(grupo,b,'Antes');
  reset role;
  -- D y E comparten otro chat; ninguno debe aparecer en la RPC de A.
  insert into public.chats(id,tipo,nombre) values (d,'grupo','Ajeno');
  insert into public.chat_miembros(chat_id,persona_id) values (d,d),(d,e);
  insert into privado.bajas(persona_id,limite) values
    (b,now()+interval '1 day'),(c,now()-interval '1 day'),(d,now()),(e,now());

  set local role service_role;
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform public.historias_publicar(a,'foto',a);
  begin
    perform public.historias_publicar(gen_random_uuid(),'foto',b);
    raise exception 'El servidor publicó después de la baja';
  exception when insufficient_privilege then null; end;
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims',jwt_b,true);
  if public.estado_de_cuenta() is null or public.mi_sesion_esta_verificada()
    or exists (select from public.perfiles) or exists (select from public.perfiles_publicos)
    or exists (select from public.mensajes) or exists (select from public.chats)
    or exists (select from public.chat_miembros) or exists (select from public.miembros_desactivados())
    or exists (select from public.cambios_amistad) or exists (select from public.notificaciones_muro)
    or exists (select from public.publicaciones) or exists (select from storage.objects where name=foto)
    or public.historias_permitida(b) or exists (select from public.historias_listar(true))
  then raise exception 'La sesión antigua conserva acceso o perdió estado_de_cuenta'; end if;
  begin
    insert into public.mensajes(chat_id,autor_id,texto) values (grupo,b,'Después');
    raise exception 'La sesión antigua escribió al grupo';
  exception when insufficient_privilege then null; end;
  begin
    perform public.gastar_pedido_de_ruta();
    raise exception 'La sesión antigua pudo pedir una ruta';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',jwt_a,true);
  if exists (select from public.perfiles_publicos where id=b)
    or exists (select from public.amistades) or exists (select from public.solicitudes_amistad)
    or exists (select from public.publicaciones where id in (b,c))
    or exists (select from public.me_gusta where publicacion_id in (a,b))
    or exists (select from public.comentarios where publicacion_id=a)
    or exists (select from public.guardados) or exists (select from public.notificaciones_muro)
    or exists (select from public.alertas_viales where autor=b)
    or exists (select from storage.objects where name=foto)
    or exists (select from public.historias_listar() where autor=b)
    or exists (select from public.historias_actividad(a)) or public.historias_permitida(b)
    or exists (select from public.historias_ocultos())
  then raise exception 'Datos inactivos visibles'; end if;
  perform public.leer_notificaciones(array[aviso]);
  perform public.historias_ocultar('{}');
  if (select array_agg(id order by id) from public.miembros_desactivados() id) is distinct from array[b,c]
    or (select count(*) from public.mensajes where autor_id=b) <> 2
    or (select count(*) from public.chat_miembros where persona_id=b) <> 2
  then raise exception 'Historial o miembros incorrectos'; end if;
  insert into public.mensajes(chat_id,autor_id,texto) values (grupo,a,'Después');
  begin
    insert into public.mensajes(chat_id,autor_id,texto) values (directo,a,'Después');
    raise exception 'Escritura directa a cuenta inactiva';
  exception when insufficient_privilege then null; end;
  begin
    perform public.abrir_chat_directo(b);
    raise exception 'Apertura de directo con inactivo';
  exception when insufficient_privilege then null; end;
  begin
    perform public.crear_grupo('Otro grupo',array[b]);
    raise exception 'Alta de grupo con inactivo';
  exception when insufficient_privilege then null; end;
  begin
    perform public.historias_reaccionar(b,true);
    raise exception 'Reacción a historia oculta';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.comentarios(publicacion_id,autor_id,texto) values (b,a,'Después');
    raise exception 'Comentario en publicación oculta';
  exception when insufficient_privilege then null; end;
  reset role;
  delete from privado.bajas where persona_id=b;
  set local role authenticated;
  if not public.historias_permitida(b) or public.historias_permitida(c)
    or not exists (select from public.historias_ocultos() id where id=b)
    or not exists (select from public.notificaciones_muro where id=aviso and not leida)
    or not exists (select from public.amistades where persona_b=b)
    or exists (select from public.miembros_desactivados() id where id=b)
    or exists (select from storage.objects where name=vendida)
  then raise exception 'La recuperación perdió datos o reactivó contenido vencido'; end if;
  insert into public.mensajes(chat_id,autor_id,texto) values (directo,a,'Recuperada');
end $$;
rollback;
