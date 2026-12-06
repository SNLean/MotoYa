/**
 * Cómo se ve el viaje en curso en la isla dinámica y en la pantalla bloqueada
 * del iPhone (Live Activity). Solo se carga en iOS, desde `mostrarEnLaIsla` en
 * src/lib/viaje-en-curso.ts.
 *
 * La función marcada con 'widget' no corre en la app: se compila aparte y corre
 * en la extensión de iOS. Por eso no puede usar nada de afuera de ella (ni
 * constantes del archivo, ni el tema, ni hooks): todo lo que muestra le llega
 * en los datos, y los colores están escritos acá adentro.
 */
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  background,
  clipShape,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

import type { DatosDeLaIsla } from '@/lib/viaje-en-curso';

const ViajeEnCurso = (datos: DatosDeLaIsla, entorno: LiveActivityEnvironment) => {
  'widget';
  // Paleta oscura de «El saludo» (src/constants/theme.ts): la isla siempre es
  // negra, y el aviso de la pantalla bloqueada lleva el mismo fondo, así el
  // contraste no depende del fondo de pantalla. La lima marca lo que está en
  // curso; con la pantalla atenuada (siempre encendida) pasa al texto claro.
  const fondo = '#141714';
  const texto = '#EDE9DD';
  const textoSecundario = '#A3ABA2';
  const lima = entorno.isLuminanceReduced ? texto : '#D4F25A';
  const sobreLima = '#141714';

  const icono = (tamano: number) => (
    <Image
      systemName={datos.icono}
      size={Math.round(tamano / 2)}
      color={sobreLima}
      modifiers={[frame({ width: tamano, height: tamano }), background(lima), clipShape('circle')]}
    />
  );
  const titulo = (
    <Text modifiers={[font({ weight: 'bold', size: 16 }), foregroundStyle(texto), lineLimit(1)]}>
      {datos.titulo}
    </Text>
  );
  const destino = (
    <Text modifiers={[font({ size: 14 }), foregroundStyle(textoSecundario), lineLimit(1)]}>
      {datos.destino}
    </Text>
  );
  const precio = (
    <Text modifiers={[font({ weight: 'bold', size: 16 }), foregroundStyle(texto)]}>
      {datos.precio}
    </Text>
  );

  return {
    // Pantalla bloqueada: es lo que ven también los iPhone sin isla.
    banner: (
      <HStack spacing={12} modifiers={[padding({ all: 16 }), activityBackgroundTint(fondo)]}>
        {icono(44)}
        <VStack alignment="leading" spacing={2}>
          {titulo}
          {destino}
        </VStack>
        <Spacer />
        {precio}
      </HStack>
    ),
    // Isla cerrada: el ícono a un lado de la cámara y qué es al otro.
    compactLeading: <Image systemName={datos.icono} color={lima} />,
    compactTrailing: (
      <Text modifiers={[font({ weight: 'semibold', size: 14 }), foregroundStyle(texto)]}>
        {datos.corto}
      </Text>
    ),
    // Isla compartida con otra app: solo el ícono.
    minimal: <Image systemName={datos.icono} color={lima} />,
    // Isla abierta (al mantenerla apretada).
    expandedLeading: icono(40),
    expandedTrailing: precio,
    expandedBottom: (
      <VStack alignment="leading" spacing={2} modifiers={[padding({ top: 4 })]}>
        {titulo}
        {destino}
      </VStack>
    ),
  };
};

export default createLiveActivity('ViajeEnCurso', ViajeEnCurso);
