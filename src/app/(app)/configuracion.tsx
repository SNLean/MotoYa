import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListaDeBloqueados } from '@/components/configuracion-de-perfil';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { cerrarSesion } from '@/lib/cuenta';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export default function ConfiguracionScreen() {
  const c = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const yo = useAppStore((s) => s.yo?.id);
  const conGuardados = useAppStore((s) => s.guardados != null);
  const [buscar, setBuscar] = useState('');
  const [bloqueados, mostrarBloqueados] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const opciones = [
    ...(conGuardados
      ? [{ titulo: 'Guardados', icono: 'guardar' as const, abrir: () => router.push('/guardados') }]
      : []),
    {
      titulo: 'Lista de bloqueados',
      icono: 'perfil' as const,
      abrir: () => mostrarBloqueados(true),
    },
  ].filter((o) => o.titulo.toLowerCase().includes(buscar.trim().toLowerCase()));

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
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.pagina,
        { paddingBottom: Math.max(Spacing.three, inset.bottom) },
      ]}>
      <View style={[styles.buscar, { backgroundColor: c.backgroundElement }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <TextInput
          accessibilityLabel="Buscar en configuración"
          placeholder="Buscar"
          placeholderTextColor={c.textSecondary}
          value={buscar}
          onChangeText={setBuscar}
          style={{ flex: 1, color: c.text, fontSize: 16 }}
        />
      </View>
      {opciones.map(({ titulo, icono, abrir }) => (
        <Pressable key={titulo} accessibilityRole="button" onPress={abrir} style={styles.fila}>
          <Icon nombre={icono} color={c.text} />
          <ThemedText style={{ flex: 1 }}>{titulo}</ThemedText>
          <Icon nombre="siguiente" size={16} color={c.textSecondary} />
        </Pressable>
      ))}
      {!opciones.length && (
        <ThemedText themeColor="textSecondary">No hay opciones con ese nombre.</ThemedText>
      )}
      <View style={styles.pie}>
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
      </View>
      {bloqueados && yo && (
        <PanelInferior cerrar={() => mostrarBloqueados(false)}>
          <ThemedText type="subtitle" accessibilityRole="header">
            Lista de bloqueados
          </ThemedText>
          <ListaDeBloqueados key={yo} yo={yo} />
          <Button titulo="Volver" variante="secundario" onPress={() => mostrarBloqueados(false)} />
        </PanelInferior>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pagina: { flexGrow: 1, padding: Spacing.three },
  buscar: {
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  fila: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pie: { marginTop: 'auto', paddingTop: Spacing.three, gap: Spacing.two },
});
