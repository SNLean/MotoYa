import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { normalizarPatente, type Errores, type MotoForm } from '@/lib/validacion';
import type { Moto } from '@/types/models';

export const MARCAS_POPULARES = [
  'Honda',
  'Yamaha',
  'Motomel',
  'Corven',
  'Gilera',
  'Zanella',
  'Bajaj',
  'Keller',
  'Suzuki',
  'Kawasaki',
];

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

  return (
    <View style={styles.campos}>
      <View style={styles.marca}>
        <TextField
          etiqueta="Marca"
          placeholder="Ej.: Honda"
          value={valor.marca}
          onChangeText={cambiar('marca')}
          error={errores.marca}
          autoCapitalize="words"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {MARCAS_POPULARES.map((marca) => (
            <Chip
              key={marca}
              texto={marca}
              seleccionado={valor.marca.trim().toLowerCase() === marca.toLowerCase()}
              onPress={() => onCambiar({ ...valor, marca })}
            />
          ))}
        </ScrollView>
      </View>
      <TextField
        etiqueta="Modelo"
        placeholder="Ej.: XR 150L"
        value={valor.modelo}
        onChangeText={cambiar('modelo')}
        error={errores.modelo}
      />
      <View style={styles.fila}>
        <View style={styles.columna}>
          <TextField
            etiqueta="Año"
            placeholder="2021"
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
            placeholder="A123BCD"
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

const styles = StyleSheet.create({
  campos: {
    gap: Spacing.three,
  },
  marca: {
    gap: Spacing.two,
  },
  chips: {
    gap: Spacing.two,
  },
  fila: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  columna: {
    flex: 1,
  },
});
