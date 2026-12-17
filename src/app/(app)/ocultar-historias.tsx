import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/datos/error';
import { cargarOcultos, guardarOcultos, historiasHabilitadas } from '@/lib/historias';
import { useAppStore } from '@/store/app-store';

export default function OcultarHistorias() {
  const yo = useAppStore((s) => s.yo?.id);
  return <PantallaOcultar key={yo} yo={yo} />;
}

function PantallaOcultar({ yo }: { yo: string | undefined }) {
  const c = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const amigos = useAppStore((s) => s.amigos);
  const usuarios = useAppStore((s) => s.usuarios);
  const [seleccion, setSeleccion] = useState<string[] | null>(null);
  const [buscar, setBuscar] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const pendiente = useRef(false);
  const [intento, reintentar] = useState(0);

  useEffect(() => {
    let activo = true;
    if (historiasHabilitadas && yo) {
      cargarOcultos()
        .then((ids) => {
          if (activo) setSeleccion(ids);
        })
        .catch((e) => {
          if (activo) setError(mensajeDeError(e));
        });
    }
    return () => {
      activo = false;
    };
  }, [yo, intento]);

  async function guardar() {
    if (!seleccion || pendiente.current) return;
    pendiente.current = true;
    setGuardando(true);
    setError('');
    try {
      await guardarOcultos(seleccion);
      if (useAppStore.getState().yo?.id === yo && router.canGoBack()) router.back();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      pendiente.current = false;
      setGuardando(false);
    }
  }

  const personas = amigos
    .map((id) => usuarios[id])
    .filter((p) => p != null)
    .filter((p) =>
      p.nombreCompleto.toLocaleLowerCase().includes(buscar.trim().toLocaleLowerCase()),
    );

  if (!historiasHabilitadas || !yo)
    return (
      <View style={styles.pagina}>
        <ThemedText>Historias no disponibles.</ThemedText>
      </View>
    );
  return (
    <View style={styles.pagina}>
      {seleccion ? (
        <>
          <ThemedText themeColor="textSecondary">
            Las personas seleccionadas no podrán ver tus historias.
          </ThemedText>
          <View style={[styles.buscar, { backgroundColor: c.backgroundElement }]}>
            <Icon nombre="buscar" color={c.textSecondary} size={20} />
            <TextInput
              accessibilityLabel="Buscar amigos"
              placeholder="Buscar amigos"
              placeholderTextColor={c.textSecondary}
              value={buscar}
              onChangeText={setBuscar}
              style={{ flex: 1, color: c.text, fontSize: 16 }}
            />
          </View>
          <FlatList
            data={personas}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <ThemedText themeColor="textSecondary">
                {buscar.trim() ? 'Sin resultados.' : 'No tenés amigos disponibles.'}
              </ThemedText>
            }
            renderItem={({ item }) => {
              const elegido = seleccion.includes(item.id);
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={item.nombreCompleto}
                  accessibilityState={{ checked: elegido, disabled: guardando }}
                  disabled={guardando}
                  onPress={() =>
                    setSeleccion((ids) =>
                      ids
                        ? elegido
                          ? ids.filter((id) => id !== item.id)
                          : [...ids, item.id]
                        : ids,
                    )
                  }
                  style={styles.fila}>
                  <Avatar persona={item} />
                  <ThemedText style={{ flex: 1 }}>{item.nombreCompleto}</ThemedText>
                  {elegido ? (
                    <Icon nombre="checkCirculo" color={c.primary} />
                  ) : (
                    <View style={[styles.circulo, { borderColor: c.borderStrong }]} />
                  )}
                </Pressable>
              );
            }}
          />
          {!!error && (
            <ThemedText accessibilityRole="alert" style={{ color: c.danger }}>
              {error}
            </ThemedText>
          )}
          <View style={{ paddingBottom: Math.max(inset.bottom, Spacing.two) }}>
            <Button titulo="Guardar" cargando={guardando} onPress={guardar} />
          </View>
        </>
      ) : error ? (
        <>
          <ThemedText accessibilityRole="alert" style={{ color: c.danger }}>
            {error}
          </ThemedText>
          <Button
            titulo="Reintentar"
            onPress={() => {
              setError('');
              reintentar((n) => n + 1);
            }}
          />
        </>
      ) : (
        <ActivityIndicator color={c.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1, padding: Spacing.three, gap: Spacing.two },
  buscar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: 10,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    minHeight: 56,
  },
  circulo: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5 },
});
