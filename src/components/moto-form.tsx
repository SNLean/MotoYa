import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { autocompletar, MARCAS, modelosDe, normalizarBusqueda, sugerir } from '@/lib/sugerencias';
import { normalizarPatente, type Errores, type MotoForm } from '@/lib/validacion';
import type { Moto } from '@/types/models';

export const MOTO_VACIA: MotoForm = { marca: '', modelo: '', anio: '', patente: '' };

export function motoAFormulario(moto: Moto | null): MotoForm {
  if (!moto) return MOTO_VACIA;
  return { marca: moto.marca, modelo: moto.modelo, anio: String(moto.anio), patente: moto.patente };
}

/** Convierte un formulario ya validado en una moto. */
export function formularioAMoto(form: MotoForm): Moto {
  return {
    marca: form.marca.trim(),
    modelo: form.modelo.trim(),
    anio: Number(form.anio.trim()),
    patente: normalizarPatente(form.patente),
  };
}

type Props = {
  valor: MotoForm;
  errores: Errores<keyof MotoForm>;
  onCambiar: (valor: MotoForm) => void;
};

export function MotoFormFields({ valor, errores, onCambiar }: Props) {
  const cambiar = (campo: keyof MotoForm) => (texto: string) =>
    onCambiar({ ...valor, [campo]: texto });
  const modelos = modelosDe(valor.marca);

  return (
    <View style={styles.campos}>
      <View style={styles.conSugerencias}>
        <TextField
          etiqueta="Marca"
          placeholder="Ej.: Honda"
          value={valor.marca}
          // Si con lo escrito queda una sola marca, se completa sola.
          onChangeText={(texto) =>
            onCambiar({ ...valor, marca: autocompletar(valor.marca, texto, MARCAS) })
          }
          error={errores.marca}
          autoCapitalize="words"
          autoCorrect={false}
        />
        <Sugerencias
          opciones={sugerir(valor.marca, MARCAS)}
          elegida={valor.marca}
          onElegir={(marca) => onCambiar({ ...valor, marca })}
        />
      </View>
      <View style={styles.conSugerencias}>
        <TextField
          etiqueta="Modelo"
          placeholder="Ej.: XR 150L"
          value={valor.modelo}
          // Los modelos salen de la marca elegida; si queda uno solo, se completa solo.
          onChangeText={(texto) =>
            onCambiar({ ...valor, modelo: autocompletar(valor.modelo, texto, modelos) })
          }
          error={errores.modelo}
          autoCorrect={false}
        />
        <Sugerencias
          opciones={sugerir(valor.modelo, modelos)}
          elegida={valor.modelo}
          onElegir={(modelo) => onCambiar({ ...valor, modelo })}
        />
      </View>
      <View style={styles.fila}>
        <View style={styles.columna}>
          <TextField
            etiqueta="Año"
            placeholder="Ej.: 2021"
            value={valor.anio}
            onChangeText={cambiar('anio')}
            error={errores.anio}
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>
        <View style={styles.columna}>
          <TextField
            etiqueta="Patente"
            placeholder="Ej.: A123BCD"
            value={valor.patente}
            onChangeText={(texto) => onCambiar({ ...valor, patente: texto.toUpperCase() })}
            error={errores.patente}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={9}
          />
        </View>
      </View>
    </View>
  );
}

type SugerenciasProps = {
  opciones: readonly string[];
  elegida: string;
  onElegir: (opcion: string) => void;
};

/**
 * Las opciones en una sola fila que se desliza de costado. La fila llega hasta
 * el borde de la pantalla: el chip cortado avisa que hay más.
 */
function Sugerencias({ opciones, elegida, onElegir }: SugerenciasProps) {
  const fila = useRef<ScrollViewInstance>(null);
  const buscada = normalizarBusqueda(elegida);
  // La elegida pasa al principio (ver `sugerir`): la fila vuelve al principio para mostrarla.
  useEffect(() => {
    fila.current?.scrollTo({ x: 0, animated: true });
  }, [buscada]);

  if (opciones.length === 0) return null;
  return (
    <ScrollView
      ref={fila}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.filaSugerencias}
      contentContainerStyle={styles.sugerencias}>
      {opciones.map((opcion) => (
        <Chip
          key={opcion}
          texto={opcion}
          seleccionado={normalizarBusqueda(opcion) === buscada}
          onPress={() => onElegir(opcion)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  campos: {
    gap: Spacing.three,
  },
  conSugerencias: {
    gap: Spacing.two,
  },
  // Sale del margen de la pantalla (el de FormScreen) para llegar a los dos bordes.
  filaSugerencias: {
    marginHorizontal: -Spacing.three,
  },
  sugerencias: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  fila: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  columna: {
    flex: 1,
  },
});
