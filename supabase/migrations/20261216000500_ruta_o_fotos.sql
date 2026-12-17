begin;

-- Una ruta siempre pertenece al original. Las citas y reposts lo referencian.
alter table public.publicaciones add constraint ruta_o_fotos
  check (ruta is null or (cardinality(fotos) = 0 and repost_de is null)) not valid;
do $$
begin
  if not exists (select from public.publicaciones
                 where ruta is not null and (cardinality(fotos) > 0 or repost_de is not null)) then
    alter table public.publicaciones validate constraint ruta_o_fotos;
  end if;
end;
$$;

create or replace function public.repost_a_la_original()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.repost_de is not null and exists (
    select from public.publicaciones p where p.id = new.repost_de and p.repost_de is not null
  ) then
    raise exception 'Un repost tiene que apuntar a la publicación original.' using errcode = 'check_violation';
  end if;
  if new.repost_de is not null and cardinality(new.fotos) > 0 and exists (
    select from public.publicaciones p where p.id = new.repost_de and p.ruta is not null
  ) then
    raise exception 'No podés agregar fotos al citar una ruta.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

commit;
