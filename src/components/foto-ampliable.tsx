import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { clamp, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { conAviso } from '@/lib/avisos';

type Props = {
  uri: string;
  children: React.ReactNode;
  etiqueta?: string;
  alAbrir?: () => Promise<string>;
};

export function FotoAmpliable({ uri, children, etiqueta = 'Ampliar foto', alAbrir }: Props) {
  const [abierta, abrir] = useState<string>();
  const cerrar = () => abrir(undefined);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        onPress={conAviso(async () => abrir(alAbrir ? await alAbrir() : uri))}>
        {children}
      </Pressable>
      {abierta && (
        <Modal animationType="fade" onRequestClose={cerrar}>
          <GestureHandlerRootView style={styles.fondo}>
            <SafeAreaView style={styles.fondo} onAccessibilityEscape={cerrar}>
              <Visor uri={abierta} cerrar={cerrar} />
            </SafeAreaView>
          </GestureHandlerRootView>
        </Modal>
      )}
    </>
  );
}

const inicial = { escala: 1, x: 0, y: 0 };

function Visor({ uri, cerrar }: { uri: string; cerrar: () => void }) {
  const [area, medir] = useState({ width: 0, height: 0 });
  const [aspecto, cambiarAspecto] = useState(1);
  const ancho = Math.min(area.width, area.height * aspecto);
  const alto = ancho / aspecto;
  const foto = useSharedValue(inicial);
  const inicio = useSharedValue(inicial);
  const foco = useSharedValue({ x: 0, y: 0 });

  function mover(escala: number, x: number, y: number) {
    'worklet';
    const dx = Math.max(0, (ancho * escala - area.width) / 2);
    const dy = Math.max(0, (alto * escala - area.height) / 2);
    foto.set({ escala, x: clamp(x, -dx, dx), y: clamp(y, -dy, dy) });
  }

  const pinza = usePinchGesture({
    onActivate(e) {
      'worklet';
      inicio.set(foto.get());
      foco.set({ x: e.focalX - area.width / 2, y: e.focalY - area.height / 2 });
    },
    onUpdate(e) {
      'worklet';
      const base = inicio.get();
      const escala = clamp(base.escala * e.scale, 1, 5);
      const factor = escala / base.escala;
      mover(
        escala,
        e.focalX - area.width / 2 + (base.x - foco.get().x) * factor,
        e.focalY - area.height / 2 + (base.y - foco.get().y) * factor,
      );
    },
  });
  const arrastre = usePanGesture({
    onUpdate(e) {
      'worklet';
      if (e.numberOfPointers !== 1) return;
      const { escala, x, y } = foto.get();
      mover(escala, x + e.changeX, y + e.changeY);
    },
  });
  const doble = useTapGesture({
    numberOfTaps: 2,
    onActivate(e) {
      'worklet';
      if (foto.get().escala > 1) foto.set(inicial);
      else mover(3, (area.width / 2 - e.x) * 2, (area.height / 2 - e.y) * 2);
    },
  });
  const gestos = useSimultaneousGestures(pinza, arrastre, doble);
  const transformacion = useAnimatedStyle(() => {
    const { x, y, escala } = foto.get();
    return { transform: [{ translateX: x }, { translateY: y }, { scale: escala }] };
  });
  function zoom(paso: number) {
    const { escala, x, y } = foto.get();
    const nueva = clamp(escala + paso, 1, 5);
    mover(nueva, (x * nueva) / escala, (y * nueva) / escala);
  }

  return (
    <>
      <View style={styles.controles}>
        <Pressable
          style={styles.boton}
          accessibilityRole="button"
          accessibilityLabel="Alejar"
          onPress={() => zoom(-1)}>
          <Text style={styles.signo}>−</Text>
        </Pressable>
        <Pressable
          style={styles.boton}
          accessibilityRole="button"
          accessibilityLabel="Acercar"
          onPress={() => zoom(1)}>
          <Text style={styles.signo}>+</Text>
        </Pressable>
        <Pressable
          style={styles.boton}
          accessibilityRole="button"
          accessibilityLabel="Cerrar foto"
          onPress={cerrar}>
          <Icon nombre="cerrar" color="white" size={26} />
        </Pressable>
      </View>
      <GestureDetector gesture={gestos}>
        <Animated.View
          style={styles.area}
          onLayout={({ nativeEvent }) => {
            medir(nativeEvent.layout);
            foto.set(inicial);
          }}>
          <Animated.View style={[styles.fondo, transformacion]}>
            <Image
              source={{ uri }}
              cachePolicy="none"
              contentFit="contain"
              style={StyleSheet.absoluteFill}
              accessibilityLabel="Foto ampliada"
              onLoad={({ source }) => cambiarAspecto(source.width / source.height)}
            />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'black' },
  area: { flex: 1, overflow: 'hidden' },
  controles: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  boton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  signo: { color: 'white', fontSize: 28 },
});
