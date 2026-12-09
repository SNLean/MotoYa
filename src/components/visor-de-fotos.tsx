import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { uriDeFoto } from '@/lib/fotos-del-telefono';

/** Fondo y texto fijos: las fotos se miran sobre negro, también en el tema claro. */
const FONDO = '#000000';
const TEXTO = '#FFFFFF';

/** Cuánto hay que bajar la foto (o proyectar el movimiento) para cerrar el visor. */
const BAJADA_PARA_CERRAR = 120;
const RESORTE = { damping: 30, stiffness: 300 };

type Props = {
  fotos: string[];
  titulo: string;
  /** Foto con la que se abre; `null` lo cierra. */
  inicial: number | null;
  onCerrar: () => void;
};

/**
 * Fotos del artículo a pantalla completa: se pasan deslizando de costado y, en iOS,
 * se acercan con dos dedos. Se cierra deslizando hacia abajo, con la cruz o con el
 * botón «atrás» de Android.
 */
export function VisorDeFotos({ fotos, titulo, inicial, onCerrar }: Props) {
  return (
    <Modal
      visible={inicial !== null}
      animationType="fade"
      presentationStyle="overFullScreen"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCerrar}>
      {inicial !== null && (
        <Contenido fotos={fotos} titulo={titulo} inicial={inicial} onCerrar={onCerrar} />
      )}
    </Modal>
  );
}

function Contenido({
  fotos,
  titulo,
  inicial,
  onCerrar,
}: Omit<Props, 'inicial'> & { inicial: number }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [actual, setActual] = useState(inicial);
  const lista = useRef<ScrollViewInstance>(null);
  /** Con una foto acercada, arrastrar mueve la foto: no cierra. */
  const [acercada, setAcercada] = useState(false);
  const bajada = useSharedValue(0);

  const arrastre = usePanGesture({
    enabled: !acercada,
    // Solo con intención vertical: de costado sigue pasando de foto.
    activeOffsetY: [-12, 12],
    failOffsetX: [-12, 12],
    onActivate: () => {
      'worklet';
      cancelAnimation(bajada);
    },
    onUpdate: (e) => {
      'worklet';
      bajada.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      // Un movimiento corto pero rápido hacia abajo también cierra.
      const proyectada = e.translationY + e.velocityY * 0.15;
      if (proyectada > BAJADA_PARA_CERRAR) {
        bajada.set(
          withTiming(height, { duration: 180 }, (terminada) => {
            if (terminada) scheduleOnRN(onCerrar);
          }),
        );
      } else {
        bajada.set(withSpring(0, { ...RESORTE, velocity: e.velocityY }));
      }
    },
  });

  const estiloDeLaFoto = useAnimatedStyle(() => ({
    transform: [{ translateY: bajada.get() }],
  }));
  // El fondo se aclara mientras se baja la foto, para que se note que se va a cerrar.
  const estiloDelFondo = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(0.7, Math.abs(bajada.get()) / (height * 0.6)),
  }));

  const alDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setActual(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <GestureHandlerRootView style={styles.flex}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, styles.fondo, estiloDelFondo]} />
      <GestureDetector gesture={arrastre}>
        <Animated.View style={[styles.flex, estiloDeLaFoto]}>
          <ScrollView
            ref={lista}
            horizontal
            pagingEnabled
            // `contentOffset` no alcanza en todas las plataformas: se vuelve a ubicar al medir.
            onLayout={() => lista.current?.scrollTo({ x: inicial * width, animated: false })}
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: inicial * width, y: 0 }}
            onMomentumScrollEnd={alDeslizar}
            onScroll={alDeslizar}
            scrollEventThrottle={100}>
            {fotos.map((foto, i) => (
              <ScrollView
                key={foto}
                style={{ width, height }}
                contentContainerStyle={styles.centrado}
                maximumZoomScale={3}
                minimumZoomScale={1}
                centerContent
                // Sin rebote vertical, así el gesto de bajar le llega al visor.
                alwaysBounceVertical={false}
                onScroll={(e) => setAcercada((e.nativeEvent.zoomScale ?? 1) > 1.01)}
                scrollEventThrottle={100}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}>
                <Image
                  source={{ uri: uriDeFoto(foto) }}
                  style={{ width, height }}
                  contentFit="contain"
                  accessibilityLabel={`${titulo}, foto ${i + 1} de ${fotos.length}`}
                />
              </ScrollView>
            ))}
          </ScrollView>
        </Animated.View>
      </GestureDetector>

      <View style={[styles.barra, { top: insets.top + Spacing.two }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar las fotos"
          onPress={onCerrar}
          hitSlop={8}
          style={({ pressed }) => [styles.cerrar, pressed && { opacity: 0.6 }]}>
          <Icon nombre="cerrar" color={TEXTO} size={22} />
        </Pressable>
        {fotos.length > 1 && (
          <View style={styles.contador}>
            <ThemedText type="smallBold" style={{ color: TEXTO }}>
              {Math.min(Math.max(actual, 0), fotos.length - 1) + 1} / {fotos.length}
            </ThemedText>
          </View>
        )}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  fondo: {
    backgroundColor: FONDO,
  },
  centrado: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barra: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cerrar: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  contador: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
});
