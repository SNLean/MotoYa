begin;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fotos-perfil','fotos-perfil',false,1048576,array['image/jpeg']);

-- Sin rutas libres ni datos del perfil: ambas variantes se derivan de los UUID.
create table public.fotos_perfil (
  persona_id uuid primary key references public.perfiles_publicos(id) on delete cascade,
  version uuid not null
);
alter table public.fotos_perfil enable row level security;
revoke all on public.fotos_perfil from public, anon, authenticated;
grant select, insert, update(version), delete on public.fotos_perfil to authenticated;
create policy foto_perfil_visible on public.fotos_perfil for select to authenticated
  using (privado.cuenta_activa(persona_id) and privado.sin_bloqueo(persona_id));
create policy foto_perfil_propia on public.fotos_perfil for all to authenticated
  using (persona_id = (select auth.uid()) and (select privado.sesion_verificada()));

-- El dueño puede limpiar cargas incompletas. Los demás sólo pueden firmar la
-- versión publicada y pasan por la misma RLS que al consultar el índice.
create policy avatar_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-perfil' and (select privado.sesion_verificada())
    and split_part(name,'/',1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(-mini)?\.jpg$');
create policy avatar_leer on storage.objects for select to authenticated
  using (bucket_id = 'fotos-perfil' and (select privado.sesion_verificada()) and (
    split_part(name,'/',1) = (select auth.uid())::text or exists (
      select from public.fotos_perfil f
      where f.persona_id = case when split_part(objects.name,'/',1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
                                then split_part(objects.name,'/',1)::uuid end
        and objects.name in (f.persona_id::text || '/' || f.version::text || '.jpg',
                             f.persona_id::text || '/' || f.version::text || '-mini.jpg')
    )));
create policy avatar_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-perfil' and (select privado.sesion_verificada())
    and split_part(name,'/',1) = (select auth.uid())::text
    and not exists (select from public.fotos_perfil f where f.persona_id = (select auth.uid())
      and split_part(objects.name,'/',2) in (f.version::text || '.jpg', f.version::text || '-mini.jpg')));

-- Incluir también versiones descartadas o subidas interrumpidas en la purga.
create or replace function public.purgar_cuenta(persona uuid) returns table(bucket text, ruta text)
language plpgsql security definer set search_path = '' as $$
begin
  perform from auth.users where id = persona for update;
  if not exists (select from privado.bajas where persona_id = persona and limite <= clock_timestamp())
    then return; end if;
  return query select o.bucket_id, o.name from storage.objects o
    where (o.bucket_id in ('fotos-articulos','historias','adjuntos-chat','fotos-perfil') and o.name like persona::text || '/%')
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
