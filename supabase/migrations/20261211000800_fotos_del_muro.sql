-- Se reutiliza el bucket privado de JPEG y las políticas por cuenta del Market.
alter table public.publicaciones add column fotos text[] not null default '{}'
  check (cardinality(fotos) <= 10 and array_position(fotos, null) is null
    and public.fotos_de_quien_vende(autor_id, fotos)
    and (repost_de is null or cardinality(fotos) = 0));
