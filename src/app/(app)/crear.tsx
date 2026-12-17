import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CamaraHistoria, FONDO_CAMARA } from '@/components/crear/camara-historia';
import { Redactar } from '@/components/crear/redactar';
import { RutaNueva } from '@/components/crear/ruta-nueva';
import { Icon } from '@/components/ui/icon';
import { Fuentes, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { vibrarSuave } from '@/lib/vibracion';
import { useAppStore } from '@/store/app-store';

/** En el orden en que se ven: la historia al medio, la publicación a un lado y la ruta al otro. */
const MODOS = [
  { id: 'publicacion', etiqueta: 'PUBLICACIÓN', titulo: 'Nueva publicación' },
  { id: 'historia', etiqueta: 'HISTORIA', titulo: 'Nueva historia' },
  { id: 'ruta', etiqueta: 'RUTA', titulo: 'Nueva ruta' },
] as const;
type Modo = (typeof MODOS)[number]['id'];

const ANCHO_MODO = 128;
const UMBRAL = 44;
const TIRA = 'rgba(22,24,29,0.92)';
const CLARO = '#FFFFFF';
const APAGADO = 'rgba(255,255,255,0.55)';

export default function CrearScreen() {
  const yo = useAppStore((s) => s.yo);
  const c = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { modo: pedido } = useLocalSearchParams<{ modo?: string }>();
  const [indice, setIndice] = useState(() => {
    const i = MODOS.findIndex((m) => m.id === pedido);
    return i < 0 ? 1 : i;
  });
  const [teclado, setTeclado] = useState(false);
  const modo: Modo = MODOS[indice].id;
  const oscuro = modo === 'historia';

  useEffect(() => {
    const abre = Keyboard.addListener('keyboardDidShow', () => setTeclado(true));
    const cierra = Keyboard.addListener('keyboardDidHide', () => setTeclado(false));
    return () => {
      abre.remove();
      cierra.remove();
    };
  }, []);

  // La tira acompaña al modo elegido, que queda siempre al centro.
  const corrimiento = useSharedValue((1 - indice) * ANCHO_MODO);
  useEffect(() => {
    corrimiento.set(withSpring((1 - indice) * ANCHO_MODO, { dampingRatio: 1, duration: 400 }));
  }, [corrimiento, indice]);
  const estiloTira = useAnimatedStyle(() => ({ transform: [{ translateX: corrimiento.get() }] }));

  // Al soltar un arrastre sobre la tira, el toque que queda debajo no cuenta como elección.
  const deslizo = useRef(0);
  function mover(paso: number) {
    setIndice((actual) => {
      const nuevo = Math.min(MODOS.length - 1, Math.max(0, actual + paso));
      if (nuevo !== actual) vibrarSuave();
      return nuevo;
    });
  }
  // Como en la tira: arrastrar a la derecha trae el modo de la izquierda.
  const gesto = {
    runOnJS: true,
    activeOffsetX: [-20, 20] as [number, number],
    failOffsetY: [-16, 16] as [number, number],
    onDeactivate: (e: { translationX: number; canceled: boolean }) => {
      if (e.canceled || Math.abs(e.translationX) < UMBRAL) return;
      deslizo.current = Date.now();
      mover(e.translationX > 0 ? -1 : 1);
    },
  };
  const enContenido = usePanGesture(gesto);
  const enTira = usePanGesture(gesto);

  if (!yo) return null;
  // Si la pantalla se abrió sola (un enlace o una recarga) no hay a dónde volver: va a Inicio.
  const cerrar = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const fondo = oscuro ? FONDO_CAMARA : c.background;
  const tinta = oscuro ? CLARO : c.text;

  return (
    <View style={[styles.flex, { backgroundColor: fondo, paddingTop: insets.top }]}>
      <StatusBar style={oscuro ? 'light' : 'auto'} />
      <View style={styles.encabezado}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={cerrar}
          style={({ pressed }) => [styles.cerrar, pressed && styles.apretado]}>
          <Icon nombre="cerrar" size={24} color={tinta} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.titulo, { color: tinta }]}>
          {MODOS[indice].titulo}
        </Text>
      </View>

      <View style={styles.flex}>
        {modo === 'historia' ? (
          <GestureDetector gesture={enContenido}>
            <View style={styles.flex}>
              <CamaraHistoria yoId={yo.id} alPublicar={cerrar} />
            </View>
          </GestureDetector>
        ) : modo === 'ruta' ? (
          <RutaNueva key={`${yo.id}-ruta`} yo={yo} alPublicar={cerrar} />
        ) : (
          <Redactar key={yo.id} yo={yo} alPublicar={cerrar} />
        )}
      </View>

      {!teclado && (
        <GestureDetector gesture={enTira}>
          <View
            accessibilityRole="tablist"
            style={[styles.pie, { paddingBottom: Math.max(insets.bottom, Spacing.two) }]}>
            <View style={styles.tira}>
              <Animated.View style={[styles.modos, estiloTira]}>
                {MODOS.map((m, i) => (
                  <Pressable
                    key={m.id}
                    accessibilityRole="tab"
                    accessibilityLabel={m.titulo}
                    accessibilityState={{ selected: i === indice }}
                    onPress={() => {
                      if (Date.now() - deslizo.current > 350) mover(i - indice);
                    }}
                    style={styles.modo}>
                    <Text style={[styles.etiqueta, { color: i === indice ? CLARO : APAGADO }]}>
                      {m.etiqueta}
                    </Text>
                  </Pressable>
                ))}
              </Animated.View>
            </View>
          </View>
        </GestureDetector>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  cerrar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  apretado: { opacity: 0.6 },
  titulo: { flex: 1, fontFamily: Fuentes.bold, fontSize: 20, lineHeight: 26 },
  pie: { alignItems: 'center', paddingTop: Spacing.two },
  tira: {
    width: ANCHO_MODO * 2.4,
    maxWidth: '92%',
    height: 48,
    borderRadius: 16,
    backgroundColor: TIRA,
    overflow: 'hidden',
    alignItems: 'center',
  },
  modos: { flexDirection: 'row', width: ANCHO_MODO * 3, height: 48 },
  modo: { width: ANCHO_MODO, height: 48, alignItems: 'center', justifyContent: 'center' },
  etiqueta: { fontFamily: Fuentes.bold, fontSize: 14, letterSpacing: 0.8 },
});
