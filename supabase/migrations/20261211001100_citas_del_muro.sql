alter table public.publicaciones
  drop constraint texto_o_repost,
  add constraint texto_o_repost check (
    (repost_de is null and char_length(btrim(texto)) between 1 and 1000)
    or (repost_de is not null and (texto = '' or (btrim(texto) <> '' and char_length(texto) <= 1000)))
  );
