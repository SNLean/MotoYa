import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { formularioAMoto, MOTO_VACIA, MotoFormFields } from '@/components/moto-form';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearDni, formatearPatente } from '@/lib/formato';
import {
  hayErrores,
  normalizarDni,
  validarDatosPersonales,
  validarMoto,
  type DatosPersonalesForm,
  type Errores,
  type MotoForm,
} from '@/lib/validacion';
import { useAppStore } from '@/store/app-store';

const PASOS = ['Tus datos', 'Tu moto', 'Revisá'] as const;

export default function RegistroScreen() {
  const registrar = useAppStore((s) => s.registrar);
  const [paso, setPaso] = useState(0);
  const [datos, setDatos] = useState<DatosPersonalesForm>({ nombre: '', apellido: '', dni: '' });
  const [erroresDatos, setErroresDatos] = useState<Errores<keyof DatosPersonalesForm>>({});
  const [tieneMoto, setTieneMoto] = useState<boolean | null>(null);
  const [moto, setMoto] = useState<MotoForm>(MOTO_VACIA);
  const [erroresMoto, setErroresMoto] = useState<Errores<keyof MotoForm>>({});

  const siguienteDatos = () => {
    const errores = validarDatosPersonales(datos);
    setErroresDatos(errores);
    if (!hayErrores(errores)) setPaso(1);
  };

  const siguienteMoto = () => {
    if (tieneMoto) {
      const errores = validarMoto(moto);
      setErroresMoto(errores);
      if (hayErrores(errores)) return;
    }
    setPaso(2);
  };

  const crearPerfil = () =>
    registrar({
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      dni: normalizarDni(datos.dni),
      moto: tieneMoto ? formularioAMoto(moto) : null,
    });

  const pie =
    paso === 0 ? (
      <Button titulo="Siguiente" onPress={siguienteDatos} />
    ) : paso === 1 ? (
      <View style={styles.botones}>
        <Button
          titulo="Atrás"
          variante="secundario"
          onPress={() => setPaso(0)}
          style={styles.flex}
        />
        <Button
          titulo="Siguiente"
          onPress={siguienteMoto}
          deshabilitado={tieneMoto === null}
          style={styles.flex}
        />
      </View>
    ) : (
      <View style={styles.botones}>
        <Button
          titulo="Atrás"
          variante="secundario"
          onPress={() => setPaso(1)}
          style={styles.flex}
        />
        <Button titulo="Crear mi perfil" onPress={crearPerfil} style={styles.flex} />
      </View>
    );

  return (
    <FormScreen pie={pie}>
      <Progreso paso={paso} />

      {paso === 0 ? (
        <>
          <ThemedText type="subtitle">¿Quién sos?</ThemedText>
          <TextField
            etiqueta="Nombre"
            placeholder="Ej.: Lucía"
            value={datos.nombre}
            onChangeText={(nombre) => setDatos({ ...datos, nombre })}
            error={erroresDatos.nombre}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
          />
          <TextField
            etiqueta="Apellido"
            placeholder="Ej.: Fernández"
            value={datos.apellido}
            onChangeText={(apellido) => setDatos({ ...datos, apellido })}
            error={erroresDatos.apellido}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
          />
          <TextField
            etiqueta="DNI"
            placeholder="Solo números"
            value={datos.dni}
            onChangeText={(dni) => setDatos({ ...datos, dni })}
            error={erroresDatos.dni}
            ayuda="Tu DNI no se muestra en tu perfil público."
            keyboardType="number-pad"
            maxLength={10}
          />
        </>
      ) : null}

      {paso === 1 ? (
        <>
          <ThemedText type="subtitle">¿Tenés moto?</ThemedText>
          <View style={styles.opciones}>
            <Chip
              texto="Sí, tengo"
              icono="moto"
              seleccionado={tieneMoto === true}
              onPress={() => setTieneMoto(true)}
            />
            <Chip
              texto="Todavía no"
              seleccionado={tieneMoto === false}
              onPress={() => setTieneMoto(false)}
            />
          </View>
          {tieneMoto ? (
            <MotoFormFields valor={moto} errores={erroresMoto} onCambiar={setMoto} />
          ) : null}
          {tieneMoto === false ? (
            <ThemedText themeColor="textSecondary">
              ¡No hay problema! Podés usar toda la comunidad, el marketplace y pedir viajes. Si más
              adelante tenés moto, la sumás desde tu perfil.
            </ThemedText>
          ) : null}
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <ThemedText type="subtitle">Revisá tus datos</ThemedText>
          <Card>
            <Fila etiqueta="Nombre" valor={`${datos.nombre.trim()} ${datos.apellido.trim()}`} />
            <Fila etiqueta="DNI" valor={formatearDni(normalizarDni(datos.dni))} />
            {tieneMoto ? (
              <>
                <Fila
                  etiqueta="Moto"
                  valor={`${moto.marca.trim()} ${moto.modelo.trim()} (${moto.anio.trim()})`}
                />
                <Fila etiqueta="Patente" valor={formatearPatente(formularioAMoto(moto).patente)} />
              </>
            ) : (
              <Fila etiqueta="Moto" valor="Todavía no tengo" />
            )}
          </Card>
          <AvisoPrivacidad />
        </>
      ) : null}
    </FormScreen>
  );
}

function Progreso({ paso }: { paso: number }) {
  const c = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Paso ${paso + 1} de ${PASOS.length}: ${PASOS[paso]}`}
      style={styles.progreso}>
      {PASOS.map((nombre, i) => (
        <View key={nombre} style={styles.flex}>
          <View
            style={[
              styles.barra,
              { backgroundColor: i <= paso ? c.primary : c.backgroundSelected },
            ]}
          />
          <ThemedText type="caption" themeColor={i === paso ? 'text' : 'textSecondary'}>
            {nombre}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.fila}>
      <ThemedText type="small" themeColor="textSecondary">
        {etiqueta}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.valor}>
        {valor}
      </ThemedText>
    </View>
  );
}

function AvisoPrivacidad() {
  const c = useTheme();
  return (
    <View style={styles.aviso}>
      <Icon nombre="candado" color={c.textSecondary} size={16} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
        Solo vos ves tu DNI y tu patente. En tu perfil público se muestran tu nombre y el modelo de
        tu moto.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  progreso: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  barra: {
    height: 4,
    borderRadius: 2,
    marginBottom: Spacing.one,
  },
  opciones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  botones: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  valor: {
    flexShrink: 1,
    textAlign: 'right',
  },
  aviso: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
});
