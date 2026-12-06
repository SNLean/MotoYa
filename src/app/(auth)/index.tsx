import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonGoogle, SeparadorO } from '@/components/boton-google';
import { Logotipo } from '@/components/logotipo';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabaseConfigurado } from '@/lib/supabase';

const ICONO = require('@/assets/images/icon.png');

const FUNCIONES: { icono: NombreIcono; texto: string }[] = [
  { icono: 'inicio', texto: 'Contá por dónde anduviste y enterate de lo que pasa en la ruta.' },
  { icono: 'market', texto: 'Comprá y vendé motos, repuestos y equipo entre pares.' },
  { icono: 'chats', texto: 'Sumá amigos y armá grupos para salir a rodar.' },
  { icono: 'moto', texto: 'Pedí un viaje o mandá un paquete con alguien de la comunidad.' },
];

export default function BienvenidaScreen() {
  const c = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.ancho}>
          <View style={styles.marca}>
            <Image source={ICONO} style={styles.icono} />
            <Logotipo tamano={52} accessibilityRole="header" style={styles.logotipo} />
            <ThemedText themeColor="textSecondary" style={styles.lema}>
              La comunidad de los que andan en moto, y de los que todavía no.
            </ThemedText>
          </View>

          <View style={styles.funciones}>
            {FUNCIONES.map((f) => (
              <View key={f.icono} style={styles.funcion}>
                <Icon nombre={f.icono} color={c.primary} size={20} />
                <ThemedText type="small" style={styles.flex}>
                  {f.texto}
                </ThemedText>
              </View>
            ))}
          </View>

          {supabaseConfigurado ? (
            <View style={styles.acciones}>
              <Button titulo="Crear mi cuenta" onPress={() => router.push('/registro')} />
              <Button
                titulo="Ya tengo cuenta"
                variante="secundario"
                onPress={() => router.push('/ingresar')}
              />
              <SeparadorO />
              <BotonGoogle />
            </View>
          ) : (
            <View style={styles.acciones}>
              <Button titulo="Crear mi perfil" onPress={() => router.push('/registro')} />
              <ThemedText type="caption" themeColor="textSecondary">
                Modo de prueba: falta conectar Supabase, así que tu perfil se guarda solo en este
                teléfono y no hay ingreso con Google.
              </ThemedText>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  contenido: {
    flexGrow: 1,
    padding: Spacing.four,
  },
  ancho: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.five,
  },
  marca: {
    paddingTop: Spacing.four,
  },
  icono: {
    width: 88,
    height: 88,
    borderRadius: 20,
  },
  logotipo: {
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  lema: {
    fontSize: 18,
    lineHeight: 25,
    maxWidth: 420,
  },
  funciones: {
    gap: Spacing.three,
  },
  funcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  // Los botones van abajo, a mano del pulgar.
  acciones: {
    marginTop: 'auto',
    gap: Spacing.three,
  },
});
