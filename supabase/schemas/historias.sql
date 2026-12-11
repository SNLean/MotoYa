-- Cada objeto es una historia. Storage fija created_at y verifica tipo y tamaño.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('historias', 'historias', false, 26214400,
  array['image/jpeg','video/mp4','video/quicktime','video/webm']);

create policy historias_crear on storage.objects for insert to authenticated
with check (bucket_id = 'historias' and (select privado.sesion_verificada())
  and name ~ ('^' || (select auth.uid())::text || '/[a-f0-9-]{36}\.(jpg|mp4|mov|webm)$'));

create policy historias_ver on storage.objects for select to authenticated
using (bucket_id = 'historias' and (select privado.sesion_verificada())
  and created_at > now() - interval '24 hours'
  and (split_part(name,'/',1) = (select auth.uid())::text or exists (
    select from public.amistades a where (select auth.uid()) in (a.persona_a,a.persona_b)
    and (case when a.persona_a = (select auth.uid()) then a.persona_b else a.persona_a end)::text = split_part(name,'/',1)
    and privado.sin_bloqueo(case when a.persona_a = (select auth.uid()) then a.persona_b else a.persona_a end)
  )));

create policy historias_borrar on storage.objects for delete to authenticated
using (bucket_id = 'historias' and (select privado.sesion_verificada())
  and split_part(name,'/',1) = (select auth.uid())::text);

create function public.historias_activas() returns table(ruta text, creada timestamptz)
language sql stable security invoker set search_path = '' as $$
  select o.name, o.created_at from storage.objects o where o.bucket_id = 'historias'
    and o.created_at > now() - interval '24 hours' order by o.created_at, o.name
$$;
revoke all on function public.historias_activas() from public, anon;
grant execute on function public.historias_activas() to authenticated;
