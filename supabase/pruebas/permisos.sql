-- Ejecutar como postgres en desarrollo. Incluye permisos heredados y por columna.
begin;
set local search_path = pg_catalog, public;
set local plpgsql.check_asserts = on;
do $$
declare
  tabla record;
  rol text;
  permiso text;
  funcion record;
begin
  for tabla in
    select oid, oid::regclass as nombre, relnamespace, relrowsecurity
    from pg_class where relkind in ('r','p')
      and relnamespace in ('public'::regnamespace,'privado'::regnamespace)
  loop
    assert tabla.relrowsecurity, 'Falta RLS en ' || tabla.nombre;
    foreach rol in array array['anon','authenticated'] loop
      assert not has_table_privilege(rol,tabla.oid,'TRUNCATE,TRIGGER,REFERENCES'),
        'Permiso administrativo: ' || rol || ' en ' || tabla.nombre;
      if rol = 'anon' or tabla.relnamespace = 'privado'::regnamespace then
        assert not has_table_privilege(rol,tabla.oid,'DELETE'), 'DELETE en ' || tabla.nombre;
        foreach permiso in array array['SELECT','INSERT','UPDATE','REFERENCES'] loop
          assert not has_any_column_privilege(rol,tabla.oid,permiso),
            rol || ' tiene ' || permiso || ' en ' || tabla.nombre;
        end loop;
      end if;
    end loop;
  end loop;

  assert to_regprocedure('public.cuenta_activa(uuid)') is null;
  assert to_regprocedure('public.fotos_de_quien_vende(uuid,text[])') is null;
  assert not has_schema_privilege('anon','privado','USAGE');
  assert (select count(*) = 3 from storage.buckets where not public and id in ('historias','fotos-articulos','ads'));
  assert not has_any_column_privilege('authenticated','privado.anuncios_del_lector','SELECT');
  foreach rol in array array['anon','authenticated','service_role'] loop
    assert not has_table_privilege(rol,'privado.avisos_ads','SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert not has_function_privilege(rol,'privado.avisar_ads()','EXECUTE');
    assert not has_function_privilege(rol,'privado.moderar_anuncio(uuid,text,integer,text)','EXECUTE');
    assert not has_function_privilege(rol,'privado.ficha_corregible(privado.anuncios,privado.emprendimientos)','EXECUTE');
    assert not exists (select from pg_proc where pronamespace = 'public'::regnamespace
      and proname in ('aprobar_anuncio','rechazar_anuncio','reenviar_anuncio','avisos_ads','leer_aviso_ads','mis_estadisticas_ads','banco_anuncios')
      and has_function_privilege(rol,oid,'EXECUTE') <> (rol = 'authenticated'));
    assert not has_function_privilege(rol,'privado.ficha_anuncio(privado.anuncios,jsonb,boolean)','EXECUTE');
    assert not has_function_privilege(rol,'privado.lugar_ads(text)','EXECUTE');
    assert not has_function_privilege(rol,'privado.medir_ads()','EXECUTE');
    assert not has_function_privilege(rol,'privado.interrumpir_ads()','EXECUTE');
    assert not has_function_privilege(rol,'privado.medir_prueba_ads()','EXECUTE');
    assert not has_table_privilege(rol,'privado.pruebas_ads','SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert not has_table_privilege(rol,'privado.resultados_ads','SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert has_function_privilege(rol,'public.iniciar_prueba_ads(uuid,uuid)','EXECUTE') = (rol = 'authenticated');
    assert has_function_privilege(rol,'public.finalizar_prueba_ads(uuid)','EXECUTE') = (rol = 'authenticated');
    assert has_function_privilege(rol,'public.pruebas_ads()','EXECUTE') = (rol = 'authenticated');
    assert not has_table_privilege(rol,'privado.historial_ads','SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert not has_table_privilege(rol,'privado.inicio_ads','SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
    assert has_function_privilege(rol,'public.estadisticas_ads(date,date)','EXECUTE') = (rol = 'authenticated');
    assert not has_table_privilege(rol,'privado.emprendimientos','SELECT,INSERT,UPDATE,DELETE');
    assert not has_table_privilege(rol,'privado.localidades_ads','SELECT,INSERT,UPDATE,DELETE');
  end loop;
  -- Lista cerrada por firma: una sobrecarga o una RPC de servicio expuesta
  -- por accidente también deben romper la prueba.
  assert (select array_agg(oid::regprocedure::text order by oid::regprocedure::text)
    from pg_proc where pronamespace = 'public'::regnamespace
      and has_function_privilege('authenticated',oid,'EXECUTE')) =
    (select array_agg(f order by f) from unnest(array[
      'abrir_chat_directo(uuid)', 'aceptar_solicitud(uuid)', 'crear_grupo(text,uuid[])',
      'soy_admin_promociones()', 'administrar_promociones()', 'promociones_visibles()',
      'configurar_promocion(uuid,text,boolean)', 'quitar_promocion(uuid)',
      'elegir_promocion(uuid[],uuid)', 'registrar_promocion(uuid,boolean)', 'ocultar_promocion(uuid)',
      'guardar_anuncio(jsonb)', 'editar_anuncio(uuid,jsonb,integer)', 'gestionar_anuncio(uuid,text)', 'banco_anuncios()',
      'estadisticas_ads(date,date)',
      'banco_anuncios(boolean)', 'aprobar_anuncio(uuid,integer)', 'rechazar_anuncio(uuid,text,integer)',
      'reenviar_anuncio(uuid,jsonb,integer)', 'avisos_ads()', 'leer_aviso_ads(uuid)', 'mis_estadisticas_ads()',
      'iniciar_prueba_ads(uuid,uuid)', 'finalizar_prueba_ads(uuid)', 'pruebas_ads()',
      'completar_privacidad(date,smallint,text,text)', 'estado_de_cuenta()',
      'gastar_pedido_de_ruta()', 'historias_activas()', 'historias_actividad(uuid)',
      'historias_borrar(uuid)', 'historias_listar(boolean)', 'historias_ocultar(uuid[])',
      'historias_ocultos()', 'historias_permitida(uuid)', 'historias_reaccionar(uuid,boolean)',
      'historias_ver(uuid)', 'leer_notificaciones(uuid[])', 'mi_privacidad()',
      'mi_sesion_esta_verificada()', 'miembros_desactivados()', 'verificar_codigo_de_ingreso(text)'
    ]) f), 'Cambió el contrato de RPC de authenticated';
  for funcion in
    select oid, oid::regprocedure as firma, prosecdef, proconfig, prosrc
    from pg_proc where pronamespace in ('privado'::regnamespace,'public'::regnamespace)
  loop
    assert position('public.cuenta_activa(' in funcion.prosrc) = 0, 'Referencia anterior en ' || funcion.firma;
    if has_function_privilege('anon',funcion.oid,'EXECUTE') then
      assert funcion.oid = 'public.preparar_registro(text,date,smallint,text,text)'::regprocedure,
        'RPC anónima inesperada: ' || funcion.firma;
    end if;
    if funcion.prosecdef and (has_function_privilege('anon',funcion.oid,'EXECUTE')
      or has_function_privilege('authenticated',funcion.oid,'EXECUTE')) then
      assert 'search_path=""' = any(funcion.proconfig), 'Ruta no fijada en ' || funcion.firma;
    end if;
  end loop;
end $$;
rollback;
