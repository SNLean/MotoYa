-- Código por mail para ingresar (decisión docs/decisiones/0029; paso 8 de la 0028): el
-- esquema privado con los códigos y las sesiones verificadas, las funciones
-- nuevo_codigo_de_ingreso (solo la clave secreta), verificar_codigo_de_ingreso y
-- mi_sesion_esta_verificada, una política restrictiva en cada tabla y en las fotos, y el
-- corte en las funciones security definer (abrir_chat_directo, crear_grupo,
-- gastar_pedido_de_ruta).
--
-- OJO: desde que se aplica, toda sesión abierta tiene que poner el código para ver datos.
-- Aplicar junto con la función mandar-codigo publicada y su secreto SMTP_CONTRASENA, y con la
-- app que trae la pantalla del código.
--
-- NO se aplica sola. Aplicarla a mano, una vez, primero en el proyecto de prueba («MotoYa»)
-- y en «MotoYa Producción» solo con el OK del dueño: Supabase > SQL Editor > pegar este
-- archivo > Run. Va entera en una transacción: si algo falla, no cambia nada. Después,
-- correr supabase/pruebas/codigo_de_ingreso.sql (y las demás pruebas, que ya usan sesiones
-- verificadas) y revisar el Security Advisor.
--
-- El resultado es el mismo que supabase/schemas/codigo_de_ingreso.sql, más las tres
-- funciones de chats.sql y limite_de_rutas.sql con el corte.

begin;

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- El código vigente de cada persona, atado a la sesión que lo pidió.
create table if not exists privado.codigos_de_ingreso (
  persona_id uuid primary key references auth.users (id) on delete cascade,
  sesion_id uuid not null references auth.sessions (id) on delete cascade,
  hash text not null,
  vence_en timestamptz not null,
  intentos integer not null default 0 check (intentos >= 0)
);

-- Cuándo se mandó cada código, para el tope por hora. Se borra lo de más de un día.
create table if not exists privado.envios_de_codigo (
  persona_id uuid not null references auth.users (id) on delete cascade,
  enviado_en timestamptz not null default now()
);
create index if not exists envios_de_codigo_persona on privado.envios_de_codigo (persona_id, enviado_en);

-- Las sesiones que ya pusieron el código. Al cerrar la sesión, Supabase la borra y se va.
create table if not exists privado.sesiones_verificadas (
  sesion_id uuid primary key references auth.sessions (id) on delete cascade,
  persona_id uuid not null references auth.users (id) on delete cascade,
  verificada_en timestamptz not null default now()
);

alter table privado.codigos_de_ingreso enable row level security;
alter table privado.envios_de_codigo enable row level security;
alter table privado.sesiones_verificadas enable row level security;
revoke all on privado.codigos_de_ingreso, privado.envios_de_codigo, privado.sesiones_verificadas
  from public, anon, authenticated;

-- La sesión de quien llama, sacada del token.
create or replace function privado.sesion_actual()
  returns uuid
  language sql
  stable
  set search_path = ''
as $$
  select nullif((select auth.jwt()) ->> 'session_id', '')::uuid;
$$;

create or replace function privado.sesion_verificada()
  returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (
    select 1 from privado.sesiones_verificadas
    where sesion_id = privado.sesion_actual() and persona_id = (select auth.uid())
  );
$$;

create or replace function privado.exigir_sesion_verificada()
  returns void
  language plpgsql
  stable
  set search_path = ''
as $$
begin
  if not privado.sesion_verificada() then
    raise exception 'Falta confirmar el código del mail.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

revoke all on function privado.sesion_actual(), privado.sesion_verificada(),
  privado.exigir_sesion_verificada() from public, anon;
grant execute on function privado.sesion_actual(), privado.sesion_verificada(),
  privado.exigir_sesion_verificada() to authenticated;

-- Para la app: ¿esta sesión ya puso el código?
create or replace function public.mi_sesion_esta_verificada()
  returns boolean
  language sql
  stable
  set search_path = ''
as $$
  select privado.sesion_verificada();
$$;

revoke all on function public.mi_sesion_esta_verificada() from public, anon;
grant execute on function public.mi_sesion_esta_verificada() to authenticated;

-- Genera un código nuevo para la persona y la sesión, reemplaza al anterior y lo devuelve
-- para mandarlo por mail. Devuelve null si ya pidió 5 en la última hora. Solo la llama la
-- función `mandar-codigo`, con la clave secreta: nunca la app.
create or replace function public.nuevo_codigo_de_ingreso(persona uuid, sesion uuid)
  returns text
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  codigo text;
begin
  if persona is null or sesion is null then
    raise exception 'Faltan la persona o la sesión.' using errcode = 'check_violation';
  end if;

  delete from privado.envios_de_codigo where enviado_en < now() - interval '1 day';
  if (select count(*) from privado.envios_de_codigo
      where persona_id = persona and enviado_en > now() - interval '1 hour') >= 5 then
    return null;
  end if;

  -- 6 cifras al azar con el generador criptográfico (el sesgo del módulo es de 0,02 %).
  codigo := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint)
    % 1000000)::text, 6, '0');

  insert into privado.codigos_de_ingreso (persona_id, sesion_id, hash, vence_en, intentos)
  values (persona, sesion,
    encode(extensions.digest(codigo || ':' || persona::text, 'sha256'), 'hex'),
    now() + interval '10 minutes', 0)
  on conflict (persona_id) do update
    set sesion_id = excluded.sesion_id, hash = excluded.hash,
        vence_en = excluded.vence_en, intentos = 0;
  insert into privado.envios_de_codigo (persona_id) values (persona);

  return codigo;
end;
$$;

revoke all on function public.nuevo_codigo_de_ingreso(uuid, uuid) from public, anon, authenticated;
grant execute on function public.nuevo_codigo_de_ingreso(uuid, uuid) to service_role;

-- Revisa el código de la sesión de quien llama. Devuelve 'ok', 'incorrecto', 'vencido',
-- 'sin-intentos' o 'sin-codigo'. Los intentos fallidos quedan guardados (no corta con error).
create or replace function public.verificar_codigo_de_ingreso(codigo text)
  returns text
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  sesion uuid := privado.sesion_actual();
  fila privado.codigos_de_ingreso;
begin
  if yo is null or sesion is null then
    raise exception 'Se necesita una sesión.' using errcode = 'insufficient_privilege';
  end if;

  select * into fila from privado.codigos_de_ingreso
  where persona_id = yo and sesion_id = sesion
  for update;

  if not found then return 'sin-codigo'; end if;
  if fila.vence_en < now() then
    delete from privado.codigos_de_ingreso where persona_id = yo;
    return 'vencido';
  end if;
  if fila.intentos >= 5 then return 'sin-intentos'; end if;

  if fila.hash = encode(extensions.digest(coalesce(codigo, '') || ':' || yo::text, 'sha256'), 'hex') then
    insert into privado.sesiones_verificadas (sesion_id, persona_id) values (sesion, yo)
    on conflict (sesion_id) do nothing;
    delete from privado.codigos_de_ingreso where persona_id = yo;
    return 'ok';
  end if;

  update privado.codigos_de_ingreso set intentos = intentos + 1 where persona_id = yo;
  return case when fila.intentos + 1 >= 5 then 'sin-intentos' else 'incorrecto' end;
end;
$$;

revoke all on function public.verificar_codigo_de_ingreso(text) from public, anon;
grant execute on function public.verificar_codigo_de_ingreso(text) to authenticated;

-- Sin el código, nada: una política restrictiva por tabla, que se suma (con «y») a las demás.
do $$
declare
  tabla text;
begin
  foreach tabla in array array[
    'perfiles', 'perfiles_publicos', 'solicitudes_amistad', 'amistades', 'publicaciones',
    'me_gusta', 'comentarios', 'articulos', 'pedidos', 'chats', 'chat_miembros', 'mensajes'
  ] loop
    execute format('drop policy if exists "Solo con el código del mail" on public.%I', tabla);
    execute format(
      'create policy "Solo con el código del mail" on public.%I as restrictive to authenticated '
      'using ((select privado.sesion_verificada())) '
      'with check ((select privado.sesion_verificada()))', tabla);
  end loop;
end $$;

drop policy if exists "Fotos solo con el código del mail" on storage.objects;
create policy "Fotos solo con el código del mail" on storage.objects as restrictive
  to authenticated
  using (bucket_id <> 'fotos-articulos' or (select privado.sesion_verificada()))
  with check (bucket_id <> 'fotos-articulos' or (select privado.sesion_verificada()));

create or replace function public.abrir_chat_directo(persona uuid)
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  par text;
  chat uuid;
begin
  -- Sin el c�digo del mail, la sesi�n no hace nada (supabase/schemas/codigo_de_ingreso.sql).
  perform privado.exigir_sesion_verificada();
  if yo is null then
    raise exception 'Se necesita una sesi�n.' using errcode = 'insufficient_privilege';
  end if;
  if persona is null or persona = yo
     or not exists (select 1 from public.perfiles p where p.id = persona) then
    raise exception 'No se puede abrir ese chat.' using errcode = 'check_violation';
  end if;
  par := least(yo, persona)::text || ':' || greatest(yo, persona)::text;
  select c.id into chat from public.chats c where c.par_directo = par;
  if chat is null then
    insert into public.chats (tipo, par_directo, creado_por)
      values ('directo', par, yo)
      on conflict (par_directo) do nothing
      returning id into chat;
    -- Si otra persona lo cre� en el mismo instante, se usa ese.
    if chat is null then
      select c.id into chat from public.chats c where c.par_directo = par;
    else
      insert into public.chat_miembros (chat_id, persona_id) values (chat, yo), (chat, persona);
    end if;
  end if;
  return chat;
end;
$$;

create or replace function public.crear_grupo(nombre text, miembros uuid[])
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  otros uuid[];
  chat uuid;
begin
  -- Sin el c�digo del mail, la sesi�n no hace nada (supabase/schemas/codigo_de_ingreso.sql).
  perform privado.exigir_sesion_verificada();
  if yo is null then
    raise exception 'Se necesita una sesi�n.' using errcode = 'insufficient_privilege';
  end if;
  select coalesce(array_agg(distinct m), '{}') into otros
    from unnest(miembros) m where m is not null and m <> yo;
  if cardinality(otros) = 0 then
    raise exception 'Un grupo necesita al menos una persona m�s.' using errcode = 'check_violation';
  end if;
  -- Solo se suma a amigas o amigos de quien crea el grupo.
  if exists (
    select 1 from unnest(otros) m
    where not exists (
      select 1 from public.amistades a
      where a.persona_a = least(yo, m) and a.persona_b = greatest(yo, m)
    )
  ) then
    raise exception 'Solo pod�s sumar a tus amigos.' using errcode = 'check_violation';
  end if;
  insert into public.chats (tipo, nombre, creado_por)
    values ('grupo', btrim(nombre), yo)
    returning id into chat;
  insert into public.chat_miembros (chat_id, persona_id)
    select chat, m from unnest(array_append(otros, yo)) m;
  return chat;
end;
$$;

create or replace function public.gastar_pedido_de_ruta()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  usados integer;
begin
  -- Sin el c�digo del mail, la sesi�n no hace nada (supabase/schemas/codigo_de_ingreso.sql).
  perform privado.exigir_sesion_verificada();
  if yo is null then
    raise exception 'Sin sesi�n' using errcode = '42501';
  end if;

  delete from public.pedidos_de_ruta where hora < now() - interval '1 day';

  insert into public.pedidos_de_ruta as p (persona_id, hora, cantidad)
  values (yo, date_trunc('hour', now()), 1)
  on conflict (persona_id, hora) do update set cantidad = p.cantidad + 1
  returning cantidad into usados;

  return usados <= 30;
end;
$$;

commit;
