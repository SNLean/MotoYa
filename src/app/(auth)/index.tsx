import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonGoogle, SeparadorO } from '@/components/boton-google';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabaseConfigurado } from '@/lib/supabase';

const FUNCIONES: { icono: NombreIcono; titulo: string; texto: string }[] = [
  {
    icono: 'inicio',
    titulo: 'Comunidad',
    texto: 'Publicá, comentá y compartí con otros motoqueros.',
  },
  {
    icono: 'market',
    titulo: 'Marketplace',
    texto: 'Comprá y vendé motos, repuestos y equipo entre personas.',
  },
  {
    icono: 'chats',
    titulo: 'Chats y grupos',
    texto: 'Sumá amigos y armá grupos para salir a rodar.',
  },
  {
    icono: 'moto',
    titulo: 'Viajes y envíos',
    texto: 'Pedí un viaje o mandá un paquete con alguien de la comunidad.',
  },
];

export default function BienvenidaScreen() {
  const c = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.ancho}>
          <View style={styles.marca}>
            <View style={[styles.logo, { backgroundColor: c.primary }]}>
              <Icon nombre="moto" color={c.onPrimary} size={40} />
            </View>
            <ThemedText type="title" accessibilityRole="header">
              MotoYa
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.centrado}>
              La comunidad de los que andan en moto, y de los que todavía no.
            </ThemedText>
          </View>

          <View style={styles.funciones}>
            {FUNCIONES.map((f) => (
              <View key={f.titulo} style={styles.funcion}>
                <View style={[styles.iconoFuncion, { backgroundColor: c.primarySoft }]}>
                  <Icon nombre={f.icono} color={c.onPrimarySoft} size={22} />
                </View>
                <View style={styles.flex}>
                  <ThemedText type="defaultBold">{f.titulo}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {f.texto}
                  </ThemedText>
                </View>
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
              <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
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
    justifyContent: 'center',
    padding: Spacing.four,
  },
  ancho: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.five,
  },
  marca: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: Radius.large,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centrado: {
    textAlign: 'center',
  },
  funciones: {
    gap: Spacing.three,
  },
  acciones: {
    gap: Spacing.three,
  },
  funcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconoFuncion: {
    width: 44,
    height: 44,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
