import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';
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
  /** Hay origen y destino para trazar la ruta. */
  puedeTrazar: boolean;
  /** Hay ruta por las calles (con Supabase); si no, las paradas van en línea recta. */
  porLasCalles: boolean;
  /** Solo después de una ruta que falló y vale la pena volver a pedir. */
  onReintentar?: () => void;
  onMover: (id: string, direccion: -1 | 1) => void;
  onQuitar: (id: string) => void;
  onBorrarTodo: () => void;
  onLayout: ViewProps['onLayout'];
};

const COMO_SUMAR =
  Platform.OS === 'web'
    ? 'Hacé clic en el mapa para sumar una parada.'
    : 'Mantené apretado el mapa o buscá una dirección para sumar una parada.';

/** Tarjeta de abajo de la pestaña Mapa: las paradas en orden y la ruta, que se traza sola. */
export function PanelDeParadas({
  paradas,
  ruta,
  error,
  cargando,
  puedeTrazar,
  porLasCalles,
  onReintentar,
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
          {porLasCalles ? (
            <ThemedText type="caption" themeColor="textSecondary">
              La ruta se traza sola por las calles. Para calcularla, tu ubicación y las paradas
              pasan por Stadia Maps. No las guardamos.
            </ThemedText>
          ) : null}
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

      {cargando ? (
        <View style={styles.trazando} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={c.primary} />
          <ThemedText type="small" themeColor="textSecondary">
            Trazando la ruta por las calles…
          </ThemedText>
        </View>
      ) : ruta ? (
        <Animated.View entering={APARECE} style={styles.resumen}>
          <ThemedText type="price">
            {formatearDistancia(ruta.distanciaMetros)} · {formatearDuracion(ruta.duracionSegundos)}
          </ThemedText>
          {/* El perfil de moto de Valhalla todavía es beta. */}
          <ThemedText type="caption" themeColor="textSecondary">
            Ruta en moto de Stadia Maps, todavía en prueba: revisá el camino antes de salir.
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
          {!puedeTrazar ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Sumá otra parada, o dejá usar tu ubicación, para trazar la ruta.
            </ThemedText>
          ) : !porLasCalles ? (
            <ThemedText type="caption" themeColor="textSecondary">
              En modo de prueba, las paradas van en línea recta.
            </ThemedText>
          ) : null}
          <View style={styles.botones}>
            {onReintentar ? (
              <Button
                titulo="Probar de nuevo"
                icono="ruta"
                onPress={onReintentar}
                style={styles.reintentar}
              />
            ) : null}
            <Button titulo="Borrar todo" variante="texto" onPress={onBorrarTodo} />
          </View>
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
  trazando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  reintentar: {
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
