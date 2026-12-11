import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { cerrarSesion } from '@/lib/cuenta';
import { cargarMisBloqueados } from '@/lib/datos/publicaciones';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export function ConfiguracionDePerfil() {
  const c = useTheme();
  const yo = useAppStore((s) => s.yo?.id);
  const [vista, mostrar] = useState<'menu' | 'lista' | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const cerrar = () => {
    if (!saliendo) mostrar(null);
  };
  async function salir() {
    setSaliendo(true);
    try {
      await cerrarSesion();
    } catch (error) {
      avisarError(error);
    } finally {
      setSaliendo(false);
    }
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Configuración del perfil"
        style={styles.tuerca}
        onPress={() => mostrar('menu')}>
        <Icon nombre="configuracion" color={c.text} />
      </Pressable>
      {vista && yo && (
        <PanelInferior cerrar={cerrar}>
          <ThemedText type="subtitle" accessibilityRole="header">
            {vista === 'menu' ? 'Configuración' : 'Lista de bloqueados'}
          </ThemedText>
          {vista === 'menu' ? (
            <>
              <Button
                titulo="LISTA DE BLOQUEADOS"
                variante="secundario"
                deshabilitado={saliendo}
                onPress={() => mostrar('lista')}
              />
              {!supabaseConfigurado && (
                <ThemedText type="caption">
                  Modo de prueba: al cerrar sesión se borran los datos de este dispositivo.
                </ThemedText>
              )}
              <Button
                titulo="Cerrar sesión"
                icono="salir"
                variante="peligro"
                cargando={saliendo}
                onPress={salir}
              />
            </>
          ) : (
            <>
              <ListaDeBloqueados key={yo} yo={yo} />
              <Button titulo="Volver" variante="secundario" onPress={() => mostrar('menu')} />
            </>
          )}
        </PanelInferior>
      )}
    </>
  );
}

function ListaDeBloqueados({ yo }: { yo: string }) {
  const usuarios = useAppStore((s) => s.usuarios);
  const locales = useAppStore((s) => s.bloqueados);
  const [ids, setIds] = useState<string[] | null>(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    if (!supabaseConfigurado) return;
    let vigente = true;
    cargarMisBloqueados(yo).then(
      (data) => {
        if (vigente) setIds(data);
      },
      () => {
        if (vigente) setFallo(true);
      },
    );
    return () => {
      vigente = false;
    };
  }, [yo]);
  const lista = supabaseConfigurado ? ids : (locales ?? []);
  if (fallo)
    return (
      <ThemedText>No pudimos cargar tus bloqueados. Volvé a intentar desde el menú.</ThemedText>
    );
  if (!lista) return <ThemedText>Cargando…</ThemedText>;
  return (
    <FlatList
      data={lista}
      keyExtractor={(id) => id}
      ListEmptyComponent={<ThemedText>No bloqueaste a nadie.</ThemedText>}
      renderItem={({ item }) => (
        <ThemedText style={styles.persona}>
          {usuarios[item]?.nombreCompleto ?? 'Cuenta bloqueada'}
        </ThemedText>
      )}
    />
  );
}

const styles = StyleSheet.create({
  tuerca: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
  persona: { paddingVertical: Spacing.two },
});
