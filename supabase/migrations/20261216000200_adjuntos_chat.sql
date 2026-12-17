begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adjuntos-chat', 'adjuntos-chat', false, 20971520, array[
  'image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm',
  'audio/mp4','audio/webm','audio/mpeg'
]);

alter table public.mensajes
  add column adjunto_tipo text,
  add column adjunto_ruta text,
  add constraint mensaje_adjunto check (
    (adjunto_tipo is null and adjunto_ruta is null) or
    (adjunto_tipo is not null and adjunto_ruta is not null and historia_id is null
      and (adjunto_tipo, texto) in (('foto','Foto'), ('video','Video'), ('audio','Audio'))
      and adjunto_ruta like autor_id::text || '/' || chat_id::text || '/%')
  );
create unique index mensajes_adjunto on public.mensajes(adjunto_ruta) where adjunto_ruta is not null;

-- La lectura de mensajes ya exige sesión verificada, membresía y ausencia de
-- bloqueo con el autor. A diferencia del texto, el medio se oculta al darlo de baja.
create policy adjunto_autor_activo on public.mensajes as restrictive for select to authenticated
  using (adjunto_ruta is null or privado.cuenta_activa(autor_id));

-- No consultar mensajes bajo RLS para decidir si se puede descartar: un bloqueo
-- podría ocultar un mensaje confirmado y dejar su archivo expuesto al borrado.
create function privado.adjunto_chat_libre(ruta text) returns boolean
language sql security definer set search_path = '' as $$
  select split_part(ruta,'/',1) = auth.uid()::text and privado.sesion_verificada()
    and not exists (select from public.mensajes where adjunto_ruta = ruta)
$$;
revoke all on function privado.adjunto_chat_libre(text) from public, anon;
grant execute on function privado.adjunto_chat_libre(text) to authenticated;

create policy adjuntos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'adjuntos-chat'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|mp4|mov|webm|m4a|mp3)$'
    and privado.adjunto_chat_libre(name)
    and exists (
      select from public.chats c where c.id::text = split_part(objects.name,'/',2)
        and (c.tipo = 'grupo' or exists (
          select from public.chat_miembros m where m.chat_id = c.id
            and m.persona_id <> (select auth.uid()) and privado.cuenta_activa(m.persona_id)
        ))
    ));
create policy adjuntos_leer on storage.objects for select to authenticated
  using (bucket_id = 'adjuntos-chat' and (
    exists (select from public.mensajes m where m.adjunto_ruta = objects.name)
    or privado.adjunto_chat_libre(name)
  ));
create policy adjuntos_descartar on storage.objects for delete to authenticated
  using (bucket_id = 'adjuntos-chat' and privado.adjunto_chat_libre(name));

-- Storage completa owner_id y metadata después del control preliminar de carga.
-- Validarlos al vincular, sin confiar en la extensión ni en el tipo del cliente.
create function privado.validar_adjunto_chat() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.autor_id is distinct from auth.uid() or not privado.estoy_en_el_chat(new.chat_id)
    or new.adjunto_ruta not like new.autor_id::text || '/' || new.chat_id::text || '/%' then
    raise insufficient_privilege;
  end if;
  perform from storage.objects o
    where o.bucket_id = 'adjuntos-chat' and o.name = new.adjunto_ruta
      and o.owner_id = new.autor_id::text
      and (o.metadata->>'size')::bigint between 1 and 20971520
      and (new.adjunto_tipo, o.metadata->>'mimetype', split_part(o.name,'.',2)) in (
        ('foto','image/jpeg','jpg'), ('foto','image/png','png'), ('foto','image/webp','webp'),
        ('video','video/mp4','mp4'), ('video','video/quicktime','mov'), ('video','video/webm','webm'),
        ('audio','audio/mp4','m4a'), ('audio','audio/webm','webm'), ('audio','audio/mpeg','mp3')
      )
    for update;
  if not found then raise check_violation using message = 'Adjunto inválido'; end if;
  return new;
end $$;
revoke all on function privado.validar_adjunto_chat() from public, anon, authenticated;
create trigger validar_adjunto_chat before insert on public.mensajes
  for each row when (new.adjunto_ruta is not null) execute function privado.validar_adjunto_chat();

-- La Edge elimina por Storage API antes de purgar la cuenta (incluye cargas pendientes).
create or replace function public.purgar_cuenta(persona uuid) returns table(bucket text, ruta text)
language plpgsql security definer set search_path = '' as $$
begin
  perform from auth.users where id = persona for update;
  if not exists (select from privado.bajas where persona_id = persona and limite <= clock_timestamp())
    then return; end if;
  return query select o.bucket_id, o.name from storage.objects o
    where (o.bucket_id in ('fotos-articulos','historias','adjuntos-chat') and o.name like persona::text || '/%')
      or (o.bucket_id = 'ads' and (
        o.name like persona::text || '/%' or exists (
          select from privado.anuncios a where a.solicitante = persona
            and (o.name in (a.logo,a.video) or o.name = any(a.fotos))))
        and not exists (select from privado.anuncios a where a.solicitante <> persona
          and (o.name in (a.logo,a.video) or o.name = any(a.fotos))))
    limit 100;
  if found then return; end if;
  update public.chats set par_directo = 'baja:' || id::text
    where tipo = 'directo' and persona::text = any(string_to_array(par_directo, ':'));
  delete from auth.users where id = persona;
end $$;

commit;
