import { StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';

import { MotoFormFields } from '@/components/moto-form';
import { ThemedText } from '@/components/themed-text';
import { Opcion } from '@/components/ui/opcion';
import { APARECE, APARECE_ERROR, DESAPARECE } from '@/constants/movimiento';
import { Spacing } from '@/constants/theme';
import type { Errores, MotoForm } from '@/lib/validacion';

type Props = {
  tieneMoto: boolean | null;
  onTieneMoto: (valor: boolean) => void;
  /** Aparece si se quiere seguir sin contestar (ver `validarTieneMoto`). */
  error?: string;
  moto: MotoForm;
  errores: Errores<keyof MotoForm>;
  onCambiarMoto: (valor: MotoForm) => void;
};

/** "¿Tenés moto?" con dos respuestas y, si tiene, patente, marca, modelo y año. */
export function PreguntaMoto({
  tieneMoto,
  onTieneMoto,
  error,
  moto,
  errores,
  onCambiarMoto,
}: Props) {
  // Al abrir la pantalla con la moto ya elegida, los campos están desde el principio:
  // solo se animan cuando aparecen o se van por una respuesta.
  return (
    <LayoutAnimationConfig skipEntering>
      <ThemedText type="subtitle">¿Tenés moto?</ThemedText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="¿Tenés moto?"
        style={styles.opciones}>
        <Opcion
          icono="moto"
          titulo="Sí, tengo moto"
          descripcion="Cargala y vas a poder aceptar viajes y paquetes de la comunidad."
          elegida={tieneMoto === true}
          onPress={() => onTieneMoto(true)}
        />
        <Opcion
          icono="aPie"
          titulo="Todavía no"
          descripcion="Usás la comunidad y el Market, y pedís viajes igual. La sumás cuando la tengas."
          elegida={tieneMoto === false}
          onPress={() => onTieneMoto(false)}
        />
      </View>
      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : null}
      {tieneMoto ? (
        <Animated.View entering={APARECE} exiting={DESAPARECE} style={styles.moto}>
          <MotoFormFields valor={moto} errores={errores} onCambiar={onCambiarMoto} />
        </Animated.View>
      ) : null}
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  opciones: {
    gap: Spacing.two,
  },
  moto: {
    paddingTop: Spacing.two,
  },
});
