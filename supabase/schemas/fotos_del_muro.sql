-- Aplicar después de publicaciones.sql y market.sql.
alter table public.publicaciones add column if not exists fotos text[] not null default '{}'
  check (cardinality(fotos) <= 10 and array_position(fotos, null) is null
    and public.fotos_de_quien_vende(autor_id, fotos)
    and (repost_de is null or texto <> '' or cardinality(fotos) = 0));
