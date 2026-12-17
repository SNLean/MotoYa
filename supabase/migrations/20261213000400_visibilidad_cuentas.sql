-- Requiere 20261213000100: sesion_verificada() ya verifica cuenta_activa(auth.uid()).
-- Ese control cubre también las sesiones antiguas, las RPC de rutas e historias,
-- las tablas privadas del usuario y Storage. Aquí se controla a la contraparte.
begin;

-- Las políticas restrictivas ALL aplican USING también como WITH CHECK.
-- Se conservan las condiciones originales de bloqueo, pertenencia y vencimiento.
create policy perfil_activo on public.perfiles_publicos as restrictive to authenticated
  using (public.cuenta_activa(id));
create policy solicitud_activa on public.solicitudes_amistad as restrictive to authenticated
  using (public.cuenta_activa(de_id) and public.cuenta_activa(para_id));
create policy amistad_activa on public.amistades as restrictive to authenticated
  using (public.cuenta_activa(persona_a) and public.cuenta_activa(persona_b));
create policy vendedor_activo on public.articulos as restrictive to authenticated
  using (public.cuenta_activa(vendedor_id));
create policy pedido_activo on public.pedidos as restrictive to authenticated
  using (public.cuenta_activa(solicitante_id)
    and (conductor_id is null or public.cuenta_activa(conductor_id)));
create policy alerta_activa on public.alertas_viales as restrictive to authenticated
  using (public.cuenta_activa(autor));

-- La moderación consulta el bloqueo real incluso si el perfil ya no es visible.
-- En particular no se deben revelar mensajes antes bloqueados en un grupo.
create or replace function privado.sin_bloqueo(persona uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select privado.sesion_verificada()) and not exists (select from public.bloqueos b where
    (b.de = auth.uid() and b.hacia = persona) or (b.hacia = auth.uid() and b.de = persona))
$$;
create policy bloqueo_activo on public.bloqueos as restrictive to authenticated
  using (public.cuenta_activa(de) and public.cuenta_activa(hacia));

-- Realtime no filtra DELETE por RLS. En una purga el WAL debe llevar solo
-- una clave opaca, como en las otras tablas publicadas, nunca el par de UUID.
alter table public.bloqueos add column evento_id uuid not null default gen_random_uuid();
create unique index bloqueos_evento on public.bloqueos(evento_id);
alter table public.bloqueos replica identity using index bloqueos_evento;
revoke insert on public.bloqueos from authenticated;
grant insert (de, hacia) on public.bloqueos to authenticated;

-- Guardados, reportes, comentarios, reacciones y avisos consultan la publicación
-- con RLS. Las citas y los reposts comprueban además la original sin recursión.
create policy publicacion_activa on public.publicaciones as restrictive to authenticated
  using (public.cuenta_activa(autor_id));
create policy comentario_activo on public.comentarios as restrictive to authenticated
  using (public.cuenta_activa(autor_id));
create policy reaccion_activa on public.me_gusta as restrictive to authenticated
  using (public.cuenta_activa(persona_id));
create policy aviso_activo on public.notificaciones_muro as restrictive to authenticated
  using (public.cuenta_activa(actor));

create or replace function privado.original_visible(original uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select original is null or (select privado.sesion_verificada()) and exists (select from public.publicaciones p
    where p.id = original and public.cuenta_activa(p.autor_id) and privado.sin_bloqueo(p.autor_id))
$$;

create or replace function public.leer_notificaciones(ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.notificaciones_muro n set leida = true
  where n.id = any(ids) and not n.leida
    and n.destinatario = (select auth.uid()) and (select privado.sesion_verificada())
    and public.cuenta_activa(n.actor) and privado.sin_bloqueo(n.actor)
    and (n.publicacion_id is null or exists (
      select from public.publicaciones p where p.id = n.publicacion_id
        and public.cuenta_activa(p.autor_id) and privado.sin_bloqueo(p.autor_id)
        and privado.original_visible(p.repost_de)));
$$;

-- El dueño puede subir antes de publicar y limpiar después de borrar. Para
-- terceros, incluso con la ruta conocida, debe existir una referencia visible.
create index publicaciones_por_foto on public.publicaciones using gin (fotos);
create index articulos_por_foto on public.articulos using gin (fotos);
create policy foto_visible on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'fotos-articulos'
    or split_part(name, '/', 1) = (select auth.uid())::text
    or exists (select from public.articulos a where a.fotos @> array[objects.name])
    or exists (select from public.publicaciones p where p.fotos @> array[objects.name]));

-- No filtrar miembros ni autores del historial. El envío directo sí requiere
-- otra persona activa (también falla si la purga ya quitó su membresía).
create or replace function privado.estoy_en_el_chat(chat uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select privado.sesion_verificada()) and exists (
    select from public.chat_miembros m where m.chat_id = chat and m.persona_id = (select auth.uid())
  )
$$;

create or replace function privado.chat_sin_bloqueo(chat uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select privado.sesion_verificada()) and not exists (
    select from public.chats c join public.chat_miembros m on m.chat_id = c.id
    where c.id = chat and c.tipo = 'directo' and not privado.sin_bloqueo(m.persona_id)
  )
$$;

create policy destinatario_activo on public.mensajes as restrictive for insert to authenticated
  with check (exists (
    select from public.chats c where c.id = mensajes.chat_id and
      (c.tipo = 'grupo' or exists (
        select from public.chat_miembros m where m.chat_id = c.id
          and m.persona_id <> (select auth.uid()) and public.cuenta_activa(m.persona_id)
      ))
  ));

create function public.miembros_desactivados() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct m.persona_id
  from public.chat_miembros yo join public.chat_miembros m using (chat_id)
  where yo.persona_id = (select auth.uid()) and (select privado.sesion_verificada())
    and privado.chat_sin_bloqueo(yo.chat_id) and not public.cuenta_activa(m.persona_id)
  order by m.persona_id
$$;
revoke all on function public.miembros_desactivados() from public, anon, service_role;
grant execute on function public.miembros_desactivados() to authenticated;

create or replace function public.abrir_chat_directo(persona uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_sesion_verificada();
  if not public.cuenta_activa(persona) or not privado.sin_bloqueo(persona) then
    raise exception 'Chat no disponible' using errcode = '42501';
  end if;
  return privado.abrir_chat_directo(persona);
end $$;

-- Conservar las reglas de la RPC original, que lee amistades sin RLS.
alter function public.crear_grupo(text, uuid[]) set schema privado;
revoke all on function privado.crear_grupo(text, uuid[]) from public, anon, authenticated, service_role;
create function public.crear_grupo(nombre text, miembros uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_sesion_verificada();
  if exists (select from unnest(miembros) m where m is not null and not public.cuenta_activa(m)) then
    raise exception 'Integrante no disponible' using errcode = '42501';
  end if;
  return privado.crear_grupo(nombre, miembros);
end $$;
revoke all on function public.crear_grupo(text, uuid[]) from public, anon, service_role;
grant execute on function public.crear_grupo(text, uuid[]) to authenticated;

-- Compartida por listar, permitir el medio, ver, reaccionar y responder.
-- El archivo propio sigue disponible únicamente para una sesión verificada.
create or replace function privado.historia_visible_a_amigo(autor uuid, creada timestamptz)
returns boolean language sql stable set search_path = '' as $$
  select creada > now() - interval '24 hours'
    and public.cuenta_activa(autor) and privado.sin_bloqueo(autor)
    and exists (
      select from public.amistades a
      where a.persona_a = least(autor, (select auth.uid()))
        and a.persona_b = greatest(autor, (select auth.uid()))
    )
    and not exists (
      select from privado.historias_exclusiones e
      where e.autor = historia_visible_a_amigo.autor and e.persona = (select auth.uid())
    )
$$;

create or replace function public.historias_actividad(historia uuid)
returns table(persona uuid, corazon boolean)
language sql stable security definer set search_path = '' as $$
  select v.persona_id, v.corazon
  from public.historias h join privado.historias_vistas v on v.historia_id = h.id
  where h.id = historia and h.autor = (select auth.uid()) and (select privado.sesion_verificada())
    and public.cuenta_activa(v.persona_id)
  order by v.persona_id
$$;

create or replace function public.historias_ocultos() returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_sesion_verificada();
  return query select e.persona from privado.historias_exclusiones e
    where e.autor = (select auth.uid()) and public.cuenta_activa(e.persona)
    order by e.persona;
end $$;

create or replace function public.historias_ocultar(personas uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  propietario uuid := auth.uid();
begin
  perform privado.exigir_sesion_verificada();
  if personas is null then
    raise exception 'Se requiere una lista de personas.' using errcode = 'invalid_parameter_value';
  end if;
  perform from public.perfiles p where p.id = propietario for no key update;
  -- Una edición no debe borrar exclusiones invisibles que volverán al recuperar.
  delete from privado.historias_exclusiones e
    where e.autor = propietario and public.cuenta_activa(e.persona);
  insert into privado.historias_exclusiones (autor, persona)
    select distinct propietario, excluida from unnest(personas) as lista(excluida)
    where public.cuenta_activa(excluida)
    on conflict do nothing;
end $$;

-- El servidor consulta historias_permitida con el JWT del lector, pero publica
-- como service_role sin auth.uid(). Revalidar tras procesar el archivo.
create or replace function public.historias_publicar(historia uuid, medio text, propietario uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if not public.cuenta_activa(propietario) then
    raise exception 'Cuenta no disponible' using errcode = '42501';
  end if;
  insert into public.historias (id, autor, tipo) values (historia, propietario, medio)
  on conflict (id) do nothing;
  if not exists (
    select from public.historias h where h.id = historia and h.autor = propietario and h.tipo = medio
  ) then
    raise exception 'El identificador de historia ya está en uso.' using errcode = 'unique_violation';
  end if;
  return historia;
end $$;

commit;
