import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { formularioAMoto, MOTO_VACIA } from '@/components/moto-form';
import { PreguntaMoto } from '@/components/pregunta-moto';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { crearCuenta, ErrorCuenta } from '@/lib/cuenta';
import { formatearDni, formatearPatente, formatearTelefono } from '@/lib/formato';
import { supabaseConfigurado } from '@/lib/supabase';
import {
  hayErrores,
  LARGO_MINIMO_CONTRASENA,
  normalizarDni,
  normalizarEmail,
  normalizarNombreCompleto,
  normalizarTelefono,
  validarCuenta,
  validarDatosPersonales,
  validarEmail,
  validarMoto,
  type CuentaForm,
  type DatosPersonalesForm,
  type Errores,
  type MotoForm,
} from '@/lib/validacion';

const PASOS = ['Tus datos', 'Tu cuenta', 'Tu moto', 'Revisá'] as const;

export default function RegistroScreen() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [datos, setDatos] = useState<DatosPersonalesForm>({
    nombreCompleto: '',
    dni: '',
    telefono: '',
  });
  const [erroresDatos, setErroresDatos] = useState<Errores<keyof DatosPersonalesForm>>({});
  const [cuenta, setCuenta] = useState<CuentaForm>({ email: '', contrasena: '', repetir: '' });
  const [erroresCuenta, setErroresCuenta] = useState<Errores<keyof CuentaForm>>({});
  const [tieneMoto, setTieneMoto] = useState<boolean | null>(null);
  const [moto, setMoto] = useState<MotoForm>(MOTO_VACIA);
  const [erroresMoto, setErroresMoto] = useState<Errores<keyof MotoForm>>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const siguienteDatos = () => {
    const errores = validarDatosPersonales(datos);
    setErroresDatos(errores);
    if (!hayErrores(errores)) setPaso(1);
  };

  const siguienteCuenta = () => {
    // En modo de prueba no hay contraseña: solo se guarda el mail.
    const errores = supabaseConfigurado
      ? validarCuenta(cuenta)
      : { email: validarEmail(cuenta.email) ?? undefined };
    setErroresCuenta(errores);
    if (!hayErrores(errores)) setPaso(2);
  };

  const siguienteMoto = () => {
    if (tieneMoto) {
      const errores = validarMoto(moto);
      setErroresMoto(errores);
      if (hayErrores(errores)) return;
    }
    setPaso(3);
  };

  const crear = async () => {
    setErrorEnvio(null);
    setEnviando(true);
    const email = normalizarEmail(cuenta.email);
    try {
      const resultado = await crearCuenta({
        nombreCompleto: normalizarNombreCompleto(datos.nombreCompleto),
        dni: normalizarDni(datos.dni),
        telefono: normalizarTelefono(datos.telefono),
        email,
        moto: tieneMoto ? formularioAMoto(moto) : null,
        contrasena: cuenta.contrasena,
      });
      if (resultado === 'confirmar-mail') {
        router.replace({ pathname: '/confirmar-mail', params: { email } });
      }
      // Si la cuenta quedó lista, la app cambia sola a la pantalla de inicio.
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
      setEnviando(false);
    }
  };

  const botones = (atras: () => void, siguiente: React.ReactNode) => (
    <View style={styles.botones}>
      <Button titulo="Atrás" variante="secundario" onPress={atras} style={styles.flex} />
      <View style={styles.flex}>{siguiente}</View>
    </View>
  );

  const pie =
    paso === 0 ? (
      <Button titulo="Siguiente" onPress={siguienteDatos} />
    ) : paso === 1 ? (
      botones(() => setPaso(0), <Button titulo="Siguiente" onPress={siguienteCuenta} />)
    ) : paso === 2 ? (
      botones(
        () => setPaso(1),
        <Button titulo="Siguiente" onPress={siguienteMoto} deshabilitado={tieneMoto === null} />,
      )
    ) : (
      botones(
        () => setPaso(2),
        <Button titulo="Crear mi cuenta" onPress={crear} cargando={enviando} />,
      )
    );

  return (
    <FormScreen pie={pie}>
      <Progreso paso={paso} />

      {paso === 0 ? (
        <>
          <ThemedText type="subtitle">¿Quién sos?</ThemedText>
          <TextField
            etiqueta="Nombre completo"
            placeholder="Ej.: Lucía Fernández"
            value={datos.nombreCompleto}
            onChangeText={(nombreCompleto) => setDatos({ ...datos, nombreCompleto })}
            error={erroresDatos.nombreCompleto}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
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
          <TextField
            etiqueta="Teléfono"
            placeholder="Ej.: 11 2345 6789"
            value={datos.telefono}
            onChangeText={(telefono) => setDatos({ ...datos, telefono })}
            error={erroresDatos.telefono}
            ayuda="Con código de área, sin 0 ni 15. No se muestra en tu perfil público."
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={20}
          />
        </>
      ) : null}

      {paso === 1 ? (
        <>
          <ThemedText type="subtitle">Tu cuenta</ThemedText>
          <ThemedText themeColor="textSecondary">
            {supabaseConfigurado
              ? 'Con tu mail y tu contraseña vas a ingresar a MotoYa.'
              : 'Modo de prueba: tu perfil se guarda solo en este teléfono.'}
          </ThemedText>
          <TextField
            etiqueta="Mail"
            placeholder="Ej.: lucia@gmail.com"
            value={cuenta.email}
            onChangeText={(email) => setCuenta({ ...cuenta, email })}
            error={erroresCuenta.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
          />
          {supabaseConfigurado ? (
            <>
              <TextField
                etiqueta="Contraseña"
                value={cuenta.contrasena}
                onChangeText={(contrasena) => setCuenta({ ...cuenta, contrasena })}
                error={erroresCuenta.contrasena}
                ayuda={`Al menos ${LARGO_MINIMO_CONTRASENA} caracteres, con letras y números.`}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
              />
              <TextField
                etiqueta="Repetí la contraseña"
                value={cuenta.repetir}
                onChangeText={(repetir) => setCuenta({ ...cuenta, repetir })}
                error={erroresCuenta.repetir}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
              />
            </>
          ) : null}
        </>
      ) : null}

      {paso === 2 ? (
        <PreguntaMoto
          tieneMoto={tieneMoto}
          onTieneMoto={setTieneMoto}
          moto={moto}
          errores={erroresMoto}
          onCambiarMoto={setMoto}
        />
      ) : null}

      {paso === 3 ? (
        <>
          <ThemedText type="subtitle">Revisá tus datos</ThemedText>
          <Card>
            <Fila etiqueta="Nombre" valor={normalizarNombreCompleto(datos.nombreCompleto)} />
            <Fila etiqueta="DNI" valor={formatearDni(normalizarDni(datos.dni))} />
            <Fila
              etiqueta="Teléfono"
              valor={formatearTelefono(normalizarTelefono(datos.telefono))}
            />
            <Fila etiqueta="Mail" valor={normalizarEmail(cuenta.email)} />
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
          {errorEnvio ? (
            <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
              {errorEnvio}
            </ThemedText>
          ) : null}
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
        Solo vos ves tu DNI, tu teléfono, tu mail y tu patente. En tu perfil público se muestran tu
        nombre y el modelo de tu moto.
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
