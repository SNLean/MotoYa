import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { Image } from 'expo-image';
import type { ImagePickerAsset } from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { mensajeDeError } from '@/lib/datos/error';
import { prepararFoto } from '@/lib/fotos-del-telefono';
import { elegirHistoria, publicarHistoria, type Medio } from '@/lib/historias';
import { vibrarExito, vibrarSuave } from '@/lib/vibracion';

/** La cámara es siempre oscura, también con la app en modo claro. */
export const FONDO_CAMARA = '#000000';
const SOBRE_CAMARA = '#FFFFFF';
const TENUE = 'rgba(255,255,255,0.72)';
const VELO = 'rgba(255,255,255,0.16)';
const ALERTA = '#FF8A80';

function Clip({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} contentFit="contain" style={styles.flex} />;
}

/** Saca la foto de la historia sin salir de la app, o la elige de la galería. */
export function CamaraHistoria({ yoId, alPublicar }: { yoId: string; alPublicar: () => void }) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const camara = useRef<CameraView>(null);
  const [lado, setLado] = useState<CameraType>('back');
  const [lista, setLista] = useState(false);
  const [medio, setMedio] = useState<Medio | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState('');
  const lock = useRef(false);

  async function ejecutar(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setProblema('');
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      setProblema(mensajeDeError(e));
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }

  const disparar = () =>
    ejecutar(async () => {
      vibrarSuave();
      const foto = await camara.current?.takePictureAsync({ quality: 1, exif: false });
      if (!foto) return;
      const uri = await prepararFoto({
        uri: foto.uri,
        width: foto.width,
        height: foto.height,
      } as ImagePickerAsset);
      setMedio({ uri, tipo: 'foto', mime: 'image/jpeg' });
    });

  const deLaGaleria = () =>
    ejecutar(async () => {
      const elegido = await elegirHistoria(false);
      if (elegido) setMedio(elegido);
    });

  const compartir = () =>
    ejecutar(async () => {
      if (!medio) return;
      await publicarHistoria(yoId, medio);
      vibrarExito();
      alPublicar();
    });

  if (medio)
    return (
      <View style={styles.flex}>
        <View style={styles.visor}>
          {medio.tipo === 'foto' ? (
            <Image
              source={medio.uri}
              contentFit="contain"
              style={styles.flex}
              accessibilityLabel="Vista previa de tu historia"
            />
          ) : (
            <Clip uri={medio.uri} />
          )}
        </View>
        <View style={styles.pie}>
          {!!problema && (
            <Text accessibilityRole="alert" style={[styles.nota, { color: ALERTA }]}>
              {problema}
            </Text>
          )}
          <Text style={styles.nota}>La ven solo tus amigos, durante 24 horas.</Text>
          <View style={styles.acciones}>
            <Pressable
              accessibilityRole="button"
              disabled={ocupado}
              onPress={() => {
                setProblema('');
                setMedio(null);
              }}
              style={({ pressed }) => [styles.descartar, pressed && styles.apretado]}>
              <Text style={styles.textoDescartar}>Descartar</Text>
            </Pressable>
            <Button
              titulo="Compartir historia"
              cargando={ocupado}
              onPress={compartir}
              style={styles.flex}
            />
          </View>
        </View>
      </View>
    );

  const sinPermiso = permiso && !permiso.granted;
  return (
    <View style={styles.flex}>
      <View style={styles.visor}>
        {permiso?.granted ? (
          <CameraView
            ref={camara}
            style={styles.flex}
            facing={lado}
            mirror={lado === 'front'}
            onCameraReady={() => setLista(true)}
          />
        ) : sinPermiso ? (
          <View style={styles.aviso}>
            <Icon nombre="camara" size={36} color={SOBRE_CAMARA} />
            <Text style={styles.tituloAviso}>Sacá la foto de tu historia</Text>
            <Text style={styles.nota}>
              {permiso.canAskAgain
                ? 'MotoYa usa la cámara solo mientras estás acá. También podés elegir una foto o un video de la galería.'
                : 'La cámara está apagada para MotoYa. Prendela en los ajustes del teléfono o elegí de la galería.'}
            </Text>
            <Button
              titulo={permiso.canAskAgain ? 'Continuar' : 'Abrir ajustes'}
              onPress={() => (permiso.canAskAgain ? void pedirPermiso() : Linking.openSettings())}
              style={styles.continuar}
            />
          </View>
        ) : null}
      </View>
      <View style={styles.pie}>
        {!!problema && (
          <Text accessibilityRole="alert" style={[styles.nota, { color: ALERTA }]}>
            {problema}
          </Text>
        )}
        <View style={styles.controles}>
          <Redondo
            icono="galeria"
            etiqueta="Elegir de la galería"
            deshabilitado={ocupado}
            onPress={deLaGaleria}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sacar foto"
            disabled={!permiso?.granted || !lista || ocupado}
            onPress={disparar}
            style={({ pressed }) => [
              styles.disparador,
              (!permiso?.granted || !lista) && styles.apagado,
              pressed && styles.apretado,
            ]}>
            <View style={styles.centroDisparador} />
          </Pressable>
          <Redondo
            icono="invertir"
            etiqueta="Cambiar de cámara"
            deshabilitado={!permiso?.granted || ocupado}
            onPress={() => {
              setLista(false);
              setLado((l) => (l === 'back' ? 'front' : 'back'));
            }}
          />
        </View>
      </View>
    </View>
  );
}

function Redondo({
  icono,
  etiqueta,
  deshabilitado,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  deshabilitado: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.redondo,
        deshabilitado && styles.apagado,
        pressed && styles.apretado,
      ]}>
      <Icon nombre={icono} size={24} color={SOBRE_CAMARA} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  visor: {
    flex: 1,
    marginHorizontal: Spacing.two,
    borderRadius: Radius.large,
    overflow: 'hidden',
    backgroundColor: '#101216',
  },
  aviso: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    gap: Spacing.two,
  },
  tituloAviso: {
    fontFamily: Fuentes.bold,
    fontSize: 22,
    lineHeight: 28,
    color: SOBRE_CAMARA,
    textAlign: 'center',
  },
  nota: {
    fontFamily: Fuentes.regular,
    fontSize: 15,
    lineHeight: 21,
    color: TENUE,
    textAlign: 'center',
  },
  continuar: { alignSelf: 'stretch', marginTop: Spacing.three },
  pie: { padding: Spacing.three, gap: Spacing.two },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
  },
  redondo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: VELO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disparador: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: SOBRE_CAMARA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centroDisparador: { width: 60, height: 60, borderRadius: 30, backgroundColor: SOBRE_CAMARA },
  apagado: { opacity: 0.4 },
  apretado: { opacity: 0.6 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  descartar: {
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    backgroundColor: VELO,
    justifyContent: 'center',
  },
  textoDescartar: { fontFamily: Fuentes.bold, fontSize: 16, color: SOBRE_CAMARA },
});
