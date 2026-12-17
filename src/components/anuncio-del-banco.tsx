import { Image } from 'expo-image';
import { openURL } from 'expo-linking';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { GaleriaDeFotos } from '@/components/galeria-de-fotos';
import { Accion, TextoDelMuro } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { useTheme } from '@/hooks/use-theme';
import { useAnunciosLocales } from '@/hooks/use-anuncios-locales';
import { Spacing } from '@/constants/theme';
import { registrarPromocion } from '@/hooks/use-promociones';
import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';
import type { Anuncio } from '@/lib/promociones';

function Video({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} contentFit="contain" nativeControls style={styles.video} />;
}

export function AnuncioDelBanco({
  anuncio,
  visible,
  alOcultar,
}: {
  anuncio: Anuncio;
  visible: boolean;
  alOcultar: () => void;
}) {
  const { marca, texto, logo, fotos, video, enlace, ciudad, provincia } = anuncio;
  const ubicacion = [ciudad, provincia].filter(Boolean).join(', ');
  const dominio = enlace && new URL(enlace).hostname;
  const c = useTheme();
  const [panel, mostrar] = useState<'menu' | 'contacto' | null>(null);
  const { gusta, guardado, cambiar } = useAnunciosLocales(anuncio);
  async function compartir() {
    try {
      await Share.share({ message: [marca, texto, enlace].filter(Boolean).join('\n') });
    } catch {
      avisarError(new ErrorDatos('No pudimos compartir la publicidad.'));
    }
  }
  async function abrir() {
    mostrar(null);
    if (!enlace || Date.now() >= anuncio.vence) return;
    try {
      await openURL(enlace);
      if (!anuncio.vistaPrevia) registrarPromocion(anuncio.id, true);
    } catch {
      avisarError(new ErrorDatos('No pudimos abrir el enlace de la marca.'));
    }
  }
  return (
    <View style={styles.contenido}>
      <View style={styles.encabezado}>
        {logo ? (
          <Image source={logo} style={styles.logo} contentFit="cover" cachePolicy="memory" />
        ) : (
          <Avatar persona={{ id: marca, nombreCompleto: marca }} size={32} />
        )}
        <View style={styles.nombre}>
          <ThemedText type="smallBold" numberOfLines={1} style={styles.marca}>
            {marca}
          </ThemedText>
          <ThemedText type="caption">Publicidad</ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Opciones de publicidad"
          style={styles.menu}
          onPress={() => mostrar('menu')}>
          <View style={[styles.linea, { backgroundColor: c.text }]} />
          <View style={[styles.linea, { backgroundColor: c.text, width: 14 }]} />
        </Pressable>
      </View>
      {fotos.length > 0 && (
        <View style={styles.multimedia}>
          <GaleriaDeFotos
            fotos={fotos}
            titulo={`Fotos de ${marca}`}
            alto="publicidad"
            onDobleToque={() => {
              if (!gusta) cambiar('gusta');
            }}
          />
        </View>
      )}
      {video && (visible ? <Video uri={video} /> : <View style={styles.video} />)}
      {!!dominio && (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Ver más en ${dominio}`}
          onPress={abrir}
          style={({ pressed }) => [styles.enlace, pressed && styles.presionado]}>
          <ThemedText type="smallBold" style={styles.llamada}>
            Ver más
          </ThemedText>
          <Icon nombre="externo" size={22} color="#fff" />
        </Pressable>
      )}
      <View style={styles.acciones}>
        <Accion
          icono={gusta ? 'meGustaActivo' : 'meGusta'}
          marcado={gusta}
          etiqueta={gusta ? 'Quitar me gusta' : 'Me gusta'}
          color={gusta ? c.danger : c.text}
          onPress={() => cambiar('gusta')}
        />
        <Accion
          icono="comentar"
          etiqueta="Consultar a la marca"
          color={c.text}
          onPress={() => mostrar('contacto')}
        />
        <Accion
          icono="privado"
          etiqueta="Compartir publicidad"
          color={c.text}
          onPress={compartir}
        />
        <View style={styles.guardar}>
          <Accion
            icono={guardado ? 'guardado' : 'guardar'}
            marcado={guardado}
            color={c.text}
            etiqueta={guardado ? 'Quitar de guardados' : 'Guardar publicidad'}
            onPress={() => cambiar('guardado')}
          />
        </View>
      </View>
      <TextoDelMuro texto={texto} marca={marca} resumir />
      {panel && (
        <PanelInferior cerrar={() => mostrar(null)}>
          <ThemedText type="defaultBold">{marca}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[anuncio.vistaPrevia ? 'Vista previa' : 'Publicidad', ubicacion]
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
          <ThemedText numberOfLines={4}>{texto}</ThemedText>
          {dominio ? (
            <Button titulo={`Visitar ${dominio}`} onPress={abrir} />
          ) : (
            panel === 'contacto' && (
              <ThemedText>La marca no agregó un enlace de contacto.</ThemedText>
            )
          )}
          {panel === 'menu' && (
            <Button
              variante="texto"
              titulo={anuncio.vistaPrevia ? 'Cerrar vista previa' : 'Ocultar esta publicidad'}
              onPress={() => {
                mostrar(null);
                alOcultar();
              }}
            />
          )}
          <Button variante="texto" titulo="Cerrar" onPress={() => mostrar(null)} />
        </PanelInferior>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { paddingBottom: Spacing.two, marginHorizontal: -Spacing.one },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    marginRight: -Spacing.two,
  },
  marca: { fontSize: 15, lineHeight: 18 },
  menu: { width: 44, height: 44, justifyContent: 'center', gap: 6, paddingLeft: 16 },
  linea: { width: 20, height: 2, borderRadius: 1 },
  nombre: { flex: 1 },
  logo: { width: 32, height: 32, borderRadius: 16 },
  multimedia: { marginHorizontal: -12 },
  video: { marginHorizontal: -12, aspectRatio: 16 / 9, backgroundColor: '#000' },
  enlace: {
    minHeight: 44,
    marginHorizontal: -12,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#099c8c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presionado: { backgroundColor: '#08796e' },
  llamada: { color: '#fff', fontSize: 15 },
  acciones: { flexDirection: 'row', marginHorizontal: -10, minHeight: 48, alignItems: 'center' },
  guardar: { marginLeft: 'auto' },
});
