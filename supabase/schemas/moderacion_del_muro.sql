create table public.bloqueos (
  de uuid not null references public.perfiles on delete cascade,
  hacia uuid not null references public.perfiles on delete cascade,
  primary key (de, hacia),
  check (de <> hacia)
);
create index bloqueos_hacia on public.bloqueos (hacia, de);
alter table public.bloqueos enable row level security;
revoke all on public.bloqueos from anon, authenticated;
grant select, insert on public.bloqueos to authenticated;
create policy participantes on public.bloqueos for select to authenticated
  using ((select privado.sesion_verificada()) and (select auth.uid()) in (de, hacia));
create policy bloquear on public.bloqueos for insert to authenticated
  with check ((select privado.sesion_verificada()) and de = (select auth.uid()));
alter publication supabase_realtime add table public.bloqueos;

-- Invoker: sólo se consideran las relaciones de la sesión actual.
create function privado.sin_bloqueo(persona uuid) returns boolean
language sql stable set search_path = '' as $$
  select not exists (select from public.bloqueos b where
    (b.de = auth.uid() and b.hacia = persona) or (b.hacia = auth.uid() and b.de = persona))
$$;

-- Evita recursión de RLS al revisar el autor de una original o los miembros del chat.
create function privado.original_visible(original uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select original is null or exists (select from public.publicaciones p
    where p.id = original and privado.sin_bloqueo(p.autor_id))
$$;
create function privado.chat_sin_bloqueo(chat uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select from public.chats c join public.chat_miembros m on m.chat_id = c.id
    where c.id = chat and c.tipo = 'directo' and not privado.sin_bloqueo(m.persona_id))
$$;
revoke all on function privado.sin_bloqueo(uuid), privado.original_visible(uuid), privado.chat_sin_bloqueo(uuid) from public;
grant execute on function privado.sin_bloqueo(uuid), privado.original_visible(uuid), privado.chat_sin_bloqueo(uuid) to authenticated;

grant delete on public.publicaciones to authenticated;
create policy eliminar_propia on public.publicaciones for delete to authenticated
  using (autor_id = (select auth.uid()) and (select privado.sesion_verificada()));
create policy muro_visible on public.publicaciones as restrictive to authenticated
  using (privado.sin_bloqueo(autor_id) and privado.original_visible(repost_de))
  with check (privado.sin_bloqueo(autor_id) and privado.original_visible(repost_de));
create policy comentarios_visibles on public.comentarios as restrictive to authenticated
  using (privado.sin_bloqueo(autor_id) and exists(select from public.publicaciones p where p.id = publicacion_id))
  with check (exists(select from public.publicaciones p where p.id = publicacion_id));
create policy reacciones_visibles on public.me_gusta as restrictive to authenticated
  using (privado.sin_bloqueo(persona_id) and exists(select from public.publicaciones p where p.id = publicacion_id))
  with check (exists(select from public.publicaciones p where p.id = publicacion_id));

create policy directos_visibles on public.chats as restrictive for select to authenticated using (privado.chat_sin_bloqueo(id));
create policy miembros_visibles on public.chat_miembros as restrictive for select to authenticated using (privado.chat_sin_bloqueo(chat_id));
create policy mensajes_visibles on public.mensajes as restrictive to authenticated
  using (privado.chat_sin_bloqueo(chat_id) and privado.sin_bloqueo(autor_id))
  with check (privado.chat_sin_bloqueo(chat_id));

alter function public.abrir_chat_directo(uuid) set schema privado;
revoke all on function privado.abrir_chat_directo(uuid) from public, authenticated, anon;
create function public.abrir_chat_directo(persona uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_sesion_verificada();
  if not privado.sin_bloqueo(persona) then
    raise exception 'Chat no disponible' using errcode = '42501';
  end if;
  return privado.abrir_chat_directo(persona);
end $$;
revoke all on function public.abrir_chat_directo(uuid) from public, anon;
grant execute on function public.abrir_chat_directo(uuid) to authenticated;

create policy fotos_sin_bloqueo on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'fotos-articulos' or not exists (select from public.bloqueos b
    where (b.de = (select auth.uid()) and b.hacia::text = split_part(name, '/', 1))
       or (b.hacia = (select auth.uid()) and b.de::text = split_part(name, '/', 1))));
