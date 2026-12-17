begin;

-- RLS y CHECK guardan el OID de la función: al moverla conservan la referencia
-- sin publicar una RPC para consultar el estado de terceros o validar rutas.
alter function public.cuenta_activa(uuid) set schema privado;
alter function public.fotos_de_quien_vende(uuid,text[]) set schema privado;
revoke all on function privado.fotos_de_quien_vende(uuid,text[]) from public, anon;
grant execute on function privado.fotos_de_quien_vende(uuid,text[]) to authenticated, service_role;

-- Los cuerpos SQL y PL/pgSQL escritos como texto sí resuelven el nombre
-- al ejecutarse. Cambiar solo la referencia en estas funciones conocidas,
-- conservando sus firmas, permisos y controles.
do $$
declare
  funcion regprocedure;
  definicion text;
begin
  foreach funcion in array array[
    'public.crear_grupo(text,uuid[])',
    'privado.historia_visible_a_amigo(uuid,timestamptz)',
    'privado.original_visible(uuid)',
    'public.abrir_chat_directo(uuid)',
    'public.mi_sesion_esta_verificada()',
    'public.historias_publicar(uuid,text,uuid)',
    'public.historias_ocultos()',
    'public.historias_actividad(uuid)',
    'public.leer_notificaciones(uuid[])',
    'public.nuevo_codigo_de_ingreso(uuid,uuid)',
    'public.miembros_desactivados()',
    'public.historias_ocultar(uuid[])'
  ]::regprocedure[] loop
    definicion := pg_get_functiondef(funcion);
    if position('public.cuenta_activa(' in definicion) = 0 then
      raise exception 'Revisar definición de % antes de migrar', funcion;
    end if;
    execute replace(definicion, 'public.cuenta_activa(', 'privado.cuenta_activa(');
  end loop;
end $$;

alter table privado.campanas_legales enable row level security;
alter table privado.avisos_legales enable row level security;

commit;
