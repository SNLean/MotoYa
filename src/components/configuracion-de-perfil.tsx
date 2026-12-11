import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cargarMisBloqueados } from '@/lib/datos/publicaciones';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

export function ConfiguracionDePerfil() {
  const c = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Configuración del perfil"
      style={styles.tuerca}
      onPress={() => router.push('/configuracion')}>
      <Icon nombre="configuracion" color={c.text} />
    </Pressable>
  );
}

export function ListaDeBloqueados({ yo }: { yo: string }) {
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
