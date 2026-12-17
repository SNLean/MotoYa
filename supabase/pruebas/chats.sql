-- Prueba de la RLS de chats y mensajes (decisión docs/decisiones/0028).
--
-- Se corre a mano en el SQL Editor del proyecto de PRUEBA («MotoYa»), nunca en producción:
-- pegar este archivo > Run. Crea tres cuentas de mentira dentro de una transacción (Ana y
-- Beto son amigos; Caro, no) y termina con `rollback`: no deja nada en la base.
-- Si todo está bien, termina sin errores y muestra «Chats: todo bien».

begin;

with cuentas as (
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'ana.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'beto.prueba@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000c', 'caro.prueba@example.com', 'authenticated', 'authenticated')
returning id
), mayores as (
  insert into privado.nacimientos(persona_id,fecha) select id,date '1990-01-01' from cuentas returning persona_id
)
insert into privado.consentimientos(persona_id,version,ip,modelo,sistema)
  select persona_id,privado.version_exigida(),'192.0.2.1','Prueba','Prueba' from mayores;

-- Una sesión por cuenta, ya con el código del mail puesto (supabase/schemas/codigo_de_ingreso.sql).
insert into auth.sessions (id, user_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';
insert into privado.sesiones_verificadas (sesion_id, persona_id)
  select id, id from auth.users where id::text like '00000000-0000-4000-8000-%';

insert into public.perfiles
  (id, nombre_completo, dni, telefono, terminos_version, terminos_aceptados_en)
values
  ('00000000-0000-4000-8000-00000000000a', 'Ana Prueba', '11111111', '1111111111', 1, now()),
  ('00000000-0000-4000-8000-00000000000b', 'Beto Prueba', '22222222', '2222222222', 1, now()),
  ('00000000-0000-4000-8000-00000000000c', 'Caro Prueba', '33333333', '3333333333', 1, now());

insert into public.amistades (persona_a, persona_b) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');

create temporary table ids (nombre text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

set local role anon;
do $$
begin
  perform 1 from public.mensajes;
  raise exception 'anon pudo leer mensajes';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform public.abrir_chat_directo('00000000-0000-4000-8000-00000000000b');
  raise exception 'anon pudo abrir un chat';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Ana abre un chat con Beto (dos veces: es el mismo), le escribe y crea un grupo con él.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000a"}', true);
do $$
declare
  directo uuid := public.abrir_chat_directo('00000000-0000-4000-8000-00000000000b');
  grupo uuid;
begin
  if public.abrir_chat_directo('00000000-0000-4000-8000-00000000000b') <> directo then
    raise exception 'Se abrió un segundo chat directo con la misma persona';
  end if;
  insert into ids values ('directo', directo);
  insert into public.reportes_chat (chat_id, reportante_id, motivo)
    values (directo, auth.uid(), 'Spam');
  begin
    insert into public.reportes_chat (chat_id, reportante_id, motivo)
      values (directo, '00000000-0000-4000-8000-00000000000b', 'Spam');
    raise exception 'Ana reportó por Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.reportes_chat;
    raise exception 'Una cuenta pudo consultar reportes privados';
  exception when insufficient_privilege then null;
  end;
  insert into public.mensajes (chat_id, autor_id, texto)
    values (directo, '00000000-0000-4000-8000-00000000000a', 'Hola Beto');
  begin
    perform public.abrir_chat_directo('00000000-0000-4000-8000-00000000000a');
    raise exception 'Ana abrió un chat consigo misma';
  exception when check_violation then null;
  end;
  begin
    insert into public.mensajes (chat_id, autor_id, texto)
      values (directo, '00000000-0000-4000-8000-00000000000b', 'Soy Beto');
    raise exception 'Ana escribió en nombre de Beto';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.crear_grupo('Con Caro', array['00000000-0000-4000-8000-00000000000c']::uuid[]);
    raise exception 'Ana sumó a un grupo a alguien que no es su amiga';
  exception when check_violation then null;
  end;
  grupo := public.crear_grupo('Rodada', array['00000000-0000-4000-8000-00000000000b']::uuid[]);
  insert into ids values ('grupo', grupo);
  begin
    insert into public.chats (tipo, nombre) values ('grupo', 'A mano');
    raise exception 'Ana creó un chat sin las funciones';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.chat_miembros (chat_id, persona_id)
      values (grupo, '00000000-0000-4000-8000-00000000000c');
    raise exception 'Ana sumó a Caro a mano';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Beto ve el chat y el mensaje, y contesta.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000b"}', true);
do $$
begin
  if (select count(*) from public.chats) <> 2 then
    raise exception 'Beto no ve sus dos chats';
  end if;
  if (select count(*) from public.mensajes) <> 1 then
    raise exception 'Beto no ve el mensaje de Ana';
  end if;
  insert into public.mensajes (chat_id, autor_id, texto)
    values ((select id from ids where nombre = 'directo'), '00000000-0000-4000-8000-00000000000b', 'Hola Ana');
  begin
    update public.mensajes set texto = 'Otra cosa';
    raise exception 'Beto editó un mensaje';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Caro no ve nada de eso ni puede escribir ahí.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","session_id":"00000000-0000-4000-8000-00000000000c"}', true);
do $$
begin
  if exists (select 1 from public.chats) or exists (select 1 from public.chat_miembros)
     or exists (select 1 from public.mensajes) then
    raise exception 'Caro ve chats ajenos';
  end if;
  begin
    insert into public.reportes_chat (chat_id, reportante_id, motivo)
      values ((select id from ids where nombre = 'grupo'), auth.uid(), 'Spam');
    raise exception 'Caro reportó un chat ajeno';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.mensajes (chat_id, autor_id, texto)
      values ((select id from ids where nombre = 'grupo'), '00000000-0000-4000-8000-00000000000c', 'Me meto');
    raise exception 'Caro escribió en un chat ajeno';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Chats: todo bien' as resultado;

rollback;
