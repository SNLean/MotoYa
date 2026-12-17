-- Ejecutar en la base de prueba después de la migración.
begin;

do $$
declare
  ruta jsonb := '{
    "tipo":"planificada","distanciaMetros":1,"duracionSegundos":604800,
    "puntos":[{"latitude":0,"longitude":0},{"latitude":90,"longitude":-180}],
    "paradas":[{"nombre":"A","coordenada":{"latitude":0,"longitude":0}},
               {"nombre":"B","coordenada":{"latitude":90,"longitude":-180}}]
  }';
  invalida jsonb;
begin
  if not privado.ruta_compartida_valida(ruta)
    or not privado.ruta_compartida_valida(ruta || '{"tipo":"recorrida"}')
  then raise exception 'Rechazó una ruta válida'; end if;

  foreach invalida in array array[
    'null'::jsonb, ruta - 'tipo', ruta || '{"gps":true}', ruta || '{"distanciaMetros":1.5}',
    ruta || '{"duracionSegundos":"1"}', ruta || '{"duracionSegundos":604801}',
    ruta #- '{puntos,1}', ruta #- '{paradas,0}',
    jsonb_set(ruta,'{paradas,1,nombre}','"  "'),
    jsonb_set(ruta,'{paradas,0,id}','123'),
    jsonb_set(ruta,'{puntos,0,longitude}','2'),
    jsonb_insert(ruta,'{puntos,1}','{"latitude":0,"longitude":0,"hora":1}'),
    jsonb_insert(ruta,'{puntos,1}','{"latitude":91,"longitude":0}'),
    jsonb_insert(ruta,'{paradas,1}','{"nombre":"X"}')
  ] loop
    if privado.ruta_compartida_valida(invalida) is not false then
      raise exception 'Aceptó ruta inválida: %', invalida;
    end if;
  end loop;
end $$;
rollback;
