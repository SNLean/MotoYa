import type { LocationPermissionResponse } from 'expo-location';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useEffectEvent, useState } from 'react';
import { Linking, LogBox, Platform, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { BuscadorDeDirecciones } from '@/components/mapa/buscador-de-direcciones';
import MapaDeParadas from '@/components/mapa/mapa-de-paradas';
import { PanelDeParadas } from '@/components/mapa/panel-de-paradas';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { APARECE, DESAPARECE } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUbicacion } from '@/hooks/use-ubicacion';
import { nombrarPunto } from '@/lib/direcciones';
import { nuevoId } from '@/lib/ids';
import {
  agregarParada,
  MAX_PARADAS,
  moverParada,
  nombreDeCoordenada,
  quitarParada,
  tramosDeLaRuta,
  type Coordenada,
  type Parada,
} from '@/lib/paradas';
import { crearTurnos, ErrorDeRuta, hayRutaPorLasCalles, pedirRuta, type Ruta } from '@/lib/ruta';

/**
 * Error conocido de Expo 58 en el iPhone (expo/expo#52503 y #54028): al montar
 * un componente DOM le manda los datos a la vista web antes de que exista, no
 * atrapa el error y los vuelve a mandar cuando la vista está lista. El mapa anda
 * igual; solo se oculta ese aviso, y solo ese. Sacarlo cuando Expo lo arregle.
 */
LogBox.ignoreLogs(["Unable to find the 'DomWebView' view with tag"]);

/**
 * Lo que espera después del último cambio de paradas para pedir la ruta: sumar
 * varias seguidas hace un solo pedido.
 */
const ESPERA_PARA_TRAZAR_MS = 600;

/**
 * Pestaña Mapa: tu ubicación, las paradas en orden (la última es el destino) y
 * la ruta en moto entre ellas, que se traza sola. Todo vive en memoria mientras
 * la app está abierta: nada se guarda en el teléfono ni en Supabase (decisión
 * docs/decisiones/0016).
 */
export default function MapaScreen() {
  const { permiso, pedirPermiso, ubicacion } = useUbicacion();
  const sinMovimiento = useReducedMotion();
  const [paradas, setParadas] = useState<Parada[]>([]);
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reintentable, setReintentable] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [margenAbajo, setMargenAbajo] = useState(0);
  const [avisoCerrado, setAvisoCerrado] = useState(false);
  // Cada cambio de paradas y cada pedido de ruta sacan un turno: solo vale la
  // respuesta del último. Una que llega tarde, de paradas viejas o de antes de
  // saber dónde estás, se descarta.
  const [turnos] = useState(crearTurnos);
  const [cambios, setCambios] = useState(0);

  const cambiarParadas = (cambio: (actuales: Parada[]) => Parada[]) => {
    setCambios(turnos.nuevo());
    setParadas(cambio);
    setRuta(null);
    setError(null);
    setReintentable(false);
    setCargando(false);
  };

  const sumarParada = (nombre: string, coordenada: Coordenada) => {
    if (paradas.length >= MAX_PARADAS) {
      setError(`Ya tenés ${MAX_PARADAS} paradas. Quitá alguna para sumar otra.`);
      setReintentable(false);
      return null;
    }
    const id = nuevoId('parada');
    cambiarParadas((actuales) => agregarParada(actuales, { id, nombre, coordenada }));
    return id;
  };

  // El punto aparece enseguida con sus coordenadas y después toma el nombre de la calle.
  const sumarPunto = async (coordenada: Coordenada) => {
    const id = sumarParada(nombreDeCoordenada(coordenada), coordenada);
    if (!id) return;
    const nombre = await nombrarPunto(coordenada);
    setParadas((actuales) => actuales.map((p) => (p.id === id ? { ...p, nombre } : p)));
  };

  const tramos = tramosDeLaRuta(ubicacion, paradas);

  const trazar = async () => {
    if (!tramos) return;
    const turno = turnos.nuevo();
    setCargando(true);
    setError(null);
    setReintentable(false);
    try {
      const nueva = await pedirRuta(tramos);
      if (turnos.esElUltimo(turno)) setRuta(nueva);
    } catch (e) {
      if (turnos.esElUltimo(turno)) {
        setError(e instanceof ErrorDeRuta ? e.message : new ErrorDeRuta('red').message);
        setReintentable(true);
      }
    } finally {
      if (turnos.esElUltimo(turno)) setCargando(false);
    }
  };

  // La ruta se traza sola: un momento después del último cambio de paradas, o
  // cuando llega tu ubicación por primera vez. Que te muevas no la vuelve a pedir.
  const trazarSola = useEffectEvent(() => {
    if (hayRutaPorLasCalles) void trazar();
  });
  const hayUbicacion = ubicacion !== null;
  useEffect(() => {
    const espera = setTimeout(trazarSola, ESPERA_PARA_TRAZAR_MS);
    return () => clearTimeout(espera);
  }, [cambios, hayUbicacion]);

  const mostrarAviso = permiso !== null && !permiso.granted && !avisoCerrado;
  // Sin paradas no hay tarjeta abajo: el mapa queda libre.
  const hayTarjeta = paradas.length > 0 || error !== null;

  return (
    <View style={styles.pantalla}>
      <MapaDeParadas
        ubicacion={ubicacion}
        paradas={paradas}
        ruta={ruta?.puntos ?? null}
        sinMovimiento={sinMovimiento}
        onElegirPunto={sumarPunto}
        onAbrirEnlace={abrirEnlace}
        margenAbajo={hayTarjeta ? margenAbajo : 0}
        dom={{ style: StyleSheet.absoluteFill, scrollEnabled: false }}
      />
      <View style={styles.arriba} pointerEvents="box-none">
        {Platform.OS === 'web' ? null : <BuscadorDeDirecciones onEncontrada={sumarParada} />}
        {mostrarAviso ? (
          <AvisoDeUbicacion
            permiso={permiso}
            onPedir={pedirPermiso}
            onCerrar={() => setAvisoCerrado(true)}
          />
        ) : null}
      </View>
      {hayTarjeta ? (
        <PanelDeParadas
          paradas={paradas}
          ruta={ruta}
          error={error}
          cargando={cargando}
          puedeTrazar={tramos !== null}
          porLasCalles={hayRutaPorLasCalles}
          onReintentar={reintentable ? trazar : undefined}
          onMover={(id, direccion) => cambiarParadas((ps) => moverParada(ps, id, direccion))}
          onQuitar={(id) => cambiarParadas((ps) => quitarParada(ps, id))}
          onBorrarTodo={() => cambiarParadas(() => [])}
          onLayout={(e) => setMargenAbajo(e.nativeEvent.layout.height + Spacing.three)}
        />
      ) : null}
    </View>
  );
}

/**
 * Los créditos del mapa, tocados en el teléfono: se abren en el navegador del
 * sistema. Solo páginas `https`, que es lo único que tienen los créditos.
 */
async function abrirEnlace(direccion: string) {
  if (direccion.startsWith('https://')) await WebBrowser.openBrowserAsync(direccion);
}

/** Pide la ubicación con el motivo a la vista, antes del cartel del sistema. */
function AvisoDeUbicacion({
  permiso,
  onPedir,
  onCerrar,
}: {
  permiso: LocationPermissionResponse;
  onPedir: () => void;
  onCerrar: () => void;
}) {
  const c = useTheme();
  const bloqueado = !permiso.canAskAgain;
  const texto = !bloqueado
    ? 'Solo con la app abierta, para mostrarte en el mapa y arrancar la ruta desde donde estás. No la guardamos.'
    : Platform.OS === 'web'
      ? 'Permití la ubicación en el navegador para verte en el mapa.'
      : 'Permití la ubicación en los ajustes del teléfono para verte en el mapa.';

  return (
    <Animated.View
      entering={APARECE}
      exiting={DESAPARECE}
      style={[styles.aviso, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.filaAviso}>
        <View style={[styles.iconoAviso, { backgroundColor: c.primarySoft }]}>
          <Icon nombre="miUbicacion" color={c.onPrimarySoft} size={20} />
        </View>
        <View style={styles.textoAviso}>
          <ThemedText type="smallBold">Usá tu ubicación</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {texto}
          </ThemedText>
        </View>
      </View>
      <View style={styles.botonesAviso}>
        {!bloqueado ? (
          <Button titulo="Usar mi ubicación" compacto onPress={onPedir} />
        ) : Platform.OS === 'web' ? null : (
          <Button titulo="Abrir ajustes" compacto onPress={() => Linking.openSettings()} />
        )}
        <Button titulo="Ahora no" variante="texto" compacto onPress={onCerrar} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  arriba: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    gap: Spacing.two,
  },
  aviso: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  filaAviso: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  iconoAviso: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAviso: {
    flex: 1,
    gap: Spacing.half,
  },
  botonesAviso: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
