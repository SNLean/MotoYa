-- La primera restricción de fotos fue creada sin darle nombre.
do $$
declare
  regla name;
begin
  select conname into strict regla from pg_constraint
    where conrelid = 'public.publicaciones'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%fotos_de_quien_vende%';
  execute format('alter table public.publicaciones drop constraint %I', regla);
  alter table public.publicaciones add constraint fotos_publicacion_validas check (
    cardinality(fotos) <= 10 and array_position(fotos, null) is null
    and public.fotos_de_quien_vende(autor_id, fotos)
    and (repost_de is null or texto <> '' or cardinality(fotos) = 0)
  );
end $$;
