import { Platform, Pressable, ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { APARECE, APARECE_ERROR, DESAPARECE } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearDistancia, formatearDuracion } from '@/lib/formato';
import type { Parada } from '@/lib/paradas';
import type { Ruta } from '@/lib/ruta';

import { NumeroDeParada } from './numero-de-parada';

type Props = {
  paradas: Parada[];
  ruta: Ruta | null;
  error: string | null;
  cargando: boolean;
  puedeTrazar: boolean;
  onTrazar: () => void;
  onMover: (id: string, direccion: -1 | 1) => void;
  onQuitar: (id: string) => void;
  onBorrarTodo: () => void;
  onLayout: ViewProps['onLayout'];
};

const COMO_SUMAR =
  Platform.OS === 'web'
    ? 'Hacé clic en el mapa para sumar una parada.'
    : 'Mantené apretado el mapa o buscá una dirección para sumar una parada.';

/** Tarjeta de abajo de la pestaña Mapa: las paradas en orden y el botón para trazar la ruta. */
export function PanelDeParadas({
  paradas,
  ruta,
  error,
  cargando,
  puedeTrazar,
  onTrazar,
  onMover,
  onQuitar,
  onBorrarTodo,
  onLayout,
}: Props) {
  const c = useTheme();

  return (
    <View
      onLayout={onLayout}
      style={[styles.panel, { backgroundColor: c.card, borderColor: c.border }]}>
      {paradas.length === 0 ? (
        <View style={styles.vacio}>
          <ThemedText type="subtitle">¿A dónde vas?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {COMO_SUMAR} La última es el destino.
          </ThemedText>
        </View>
      ) : (
        <ScrollView style={styles.lista} contentContainerStyle={styles.contenidoLista}>
          {paradas.map((parada, i) => {
            const destino = i === paradas.length - 1;
            const lugar = destino ? 'el destino' : `la parada ${i + 1}`;
            return (
              <Animated.View
                key={parada.id}
                entering={APARECE}
                exiting={DESAPARECE}
                style={styles.fila}>
                <NumeroDeParada numero={i + 1} destino={destino} chico />
                <View style={styles.nombre}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {parada.nombre}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {destino ? 'Destino' : `Parada ${i + 1}`}
                  </ThemedText>
                </View>
                <BotonChico
                  icono="subir"
                  etiqueta={`Subir ${lugar}`}
                  deshabilitado={i === 0}
                  onPress={() => onMover(parada.id, -1)}
                />
                <BotonChico
                  icono="bajar"
                  etiqueta={`Bajar ${lugar}`}
                  deshabilitado={destino}
                  onPress={() => onMover(parada.id, 1)}
                />
                <BotonChico
                  icono="cerrar"
                  etiqueta={`Quitar ${lugar}`}
                  onPress={() => onQuitar(parada.id)}
                />
              </Animated.View>
            );
          })}
        </ScrollView>
      )}

      {ruta ? (
        <Animated.View entering={APARECE} style={styles.resumen}>
          <ThemedText type="price">
            {formatearDistancia(ruta.distanciaMetros)} · {formatearDuracion(ruta.duracionSegundos)}
          </ThemedText>
          {/* Google pide avisar que la ruta para moto todavía está en prueba. */}
          <ThemedText type="caption" themeColor="textSecondary">
            Ruta para moto de Google, todavía en prueba: revisá el camino antes de salir.
          </ThemedText>
        </Animated.View>
      ) : null}

      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : null}

      {paradas.length > 0 ? (
        <>
          <View style={styles.botones}>
            <Button
              titulo="Trazar ruta"
              icono="ruta"
              onPress={onTrazar}
              cargando={cargando}
              deshabilitado={!puedeTrazar}
              style={styles.trazar}
            />
            <Button titulo="Borrar todo" variante="texto" onPress={onBorrarTodo} />
          </View>
          {ruta ? null : (
            <ThemedText type="caption" themeColor="textSecondary">
              {puedeTrazar
                ? 'Para trazarla, tu ubicación y las paradas pasan por Google. No las guardamos.'
                : 'Sumá otra parada, o dejá usar tu ubicación, para trazar la ruta.'}
            </ThemedText>
          )}
        </>
      ) : null}
    </View>
  );
}

function BotonChico({
  icono,
  etiqueta,
  deshabilitado = false,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  deshabilitado?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.botonChico,
        pressed && { backgroundColor: c.backgroundElement },
        deshabilitado && styles.deshabilitado,
      ]}>
      <Icon nombre={icono} color={c.text} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    maxHeight: '55%',
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  vacio: {
    gap: Spacing.one,
  },
  lista: {
    flexGrow: 0,
  },
  contenidoLista: {
    gap: Spacing.two,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  nombre: {
    flex: 1,
  },
  resumen: {
    gap: Spacing.half,
  },
  botones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  trazar: {
    flex: 1,
  },
  botonChico: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deshabilitado: {
    opacity: 0.35,
  },
});
