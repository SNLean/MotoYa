import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArticuloCard } from '@/components/articulo-card';
import { MarketVacio } from '@/components/market-vacio';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Icon } from '@/components/ui/icon';
import { Colors, Fuentes, MaxContentWidth } from '@/constants/theme';
import { useFavoritosMarket } from '@/hooks/use-favoritos-market';
import { useTheme } from '@/hooks/use-theme';
import { filtrarMarket } from '@/lib/filtrar-market';
import { useAppStore } from '@/store/app-store';

type Filtros = Parameters<typeof filtrarMarket>[1];
type Opciones = Pick<Filtros, 'orden' | 'estado' | 'ubicacion'>;
const inicial: Opciones = { orden: 'recientes', estado: null, ubicacion: '' };
const ordenes = {
  recientes: 'Más recientes',
  menor: 'Menor precio',
  mayor: 'Mayor precio',
} as const;
const categorias = [
  'Todo',
  'Motos',
  'Repuestos',
  'Cascos',
  'Indumentaria',
  'Accesorios',
  'Otros',
] as const;
const dibujos = {
  Todo: 'M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z',
  Motos:
    'M2 7h6l2 2 4-2h2l-1-2h-3V3h4l4 8a5 5 0 1 1-2 1l-1-2-4 7H9a4.5 4.5 0 1 1-4-6h2zm17 7a2.5 2.5 0 1 0 2-1l1 3-2 1zm-14-1a2.5 2.5 0 1 0 2 4H4l2-4z',
  Repuestos:
    'M21 3l-5 5-2-2 5-5a7 7 0 0 0-9 8L2 17a3.5 3.5 0 0 0 5 5l8-8a7 7 0 0 0 6-11ZM5 18a1 1 0 1 1 0 2 1 1 0 1 1 0-2Z',
  Cascos: 'M2 15A10 10 0 0 1 21.6 9H11l2 5 9 1v4L9 22l-7-3Zm12-4h8v2l-7-.7Z',
  Indumentaria: 'M8 2a4 4 0 0 0 8 0l7 4-3 6-2-1v11H6V11l-2 1-3-6Z',
  Accesorios: 'M3 7h4a5 5 0 0 1 10 0h4l1 15H2zm6 0h6a3 3 0 0 0-6 0Z',
  Otros: 'M2 3h10l10 10-9 9L2 11zm5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Z',
  filtros:
    'M2 5h3a3 3 0 0 1 6 0h11v2H11a3 3 0 0 1-6 0H2zm0 12h11a3 3 0 0 1 6 0h3v2h-3a3 3 0 0 1-6 0H2Z',
  abajo: 'M2 7l10 10L22 7l-2-2-8 8-8-8Z',
};
function Simbolo({
  nombre,
  color,
  size = 22,
}: {
  nombre: keyof typeof dibujos;
  color: string;
  size?: number;
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><path fill="${color}" fill-rule="evenodd" d="${dibujos[nombre]}"/></svg>`;
  return (
    <Image
      source={{ uri: `data:image/svg+xml;base64,${btoa(svg)}` }}
      style={{ width: size, height: size }}
    />
  );
}

export default function MarketScreen() {
  const c = useTheme();
  const claro = c === Colors.light;
  const papel = claro ? '#FFFFFF' : c.card;
  const fondo = claro ? '#F6F7F5' : c.background;
  const borde = claro ? '#E5E9E5' : c.border;
  const suave = claro ? '#EAF4EE' : c.primarySoft;
  const router = useRouter();
  const articulos = useAppStore((s) => s.articulos);
  const cuenta = useAppStore((s) => s.yo?.id);
  const { favoritos, alternar } = useFavoritosMarket(cuenta);
  const [vista, setVista] = useState<Filtros['vista']>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<Filtros['categoria']>(null);
  const [opciones, setOpciones] = useState(inicial);
  const [edicion, setEdicion] = useState<Opciones | null>(null);
  const resultados = useMemo(
    () => filtrarMarket(articulos, { ...opciones, categoria, busqueda, vista, cuenta, favoritos }),
    [articulos, opciones, categoria, busqueda, vista, cuenta, favoritos],
  );
  const filtrando = !!(categoria || busqueda.trim() || opciones.estado || opciones.ubicacion);
  const propios = vista === 'propios';
  const guardados = vista === 'favoritos';
  const vender = () => router.push('/vender');
  const abrir = () => setEdicion(opciones);
  const cerrar = () => setEdicion(null);
  const limpiar = () => {
    setBusqueda('');
    setCategoria(null);
    setOpciones(inicial);
    setVista('todos');
  };
  const accionVender = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Vender algo"
      onPress={vender}
      style={({ pressed }) => [
        s.vender,
        { backgroundColor: c.primary, opacity: pressed ? 0.8 : 1 },
      ]}>
      <Icon nombre="agregar" color={c.onPrimary} size={18} />
      <ThemedText type="defaultBold" style={{ color: c.onPrimary }}>
        Vender
      </ThemedText>
    </Pressable>
  );
  const encabezado = (
    <View>
      <View style={[s.cabecera, { backgroundColor: papel, borderColor: borde }]}>
        <View style={s.fila}>
          <View style={[s.buscador, { backgroundColor: fondo, borderColor: borde }]}>
            <Icon nombre="buscar" color={c.textSecondary} size={18} />
            <TextInput
              accessibilityLabel="Buscar en el marketplace"
              placeholder="Buscar motos, cascos y más"
              placeholderTextColor={c.textSecondary}
              value={busqueda}
              onChangeText={setBusqueda}
              returnKeyType="search"
              style={[s.input, { color: c.text }]}
            />
            {!!busqueda && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={10}
                onPress={() => setBusqueda('')}>
                <Icon nombre="cerrar" color={c.textSecondary} size={16} />
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filtros"
            onPress={abrir}
            style={[
              s.filtro,
              { backgroundColor: opciones.estado || opciones.ubicacion ? c.primary : suave },
            ]}>
            <Simbolo
              nombre="filtros"
              color={opciones.estado || opciones.ubicacion ? c.onPrimary : c.primary}
            />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filtrar por ubicación"
          style={s.zona}
          onPress={abrir}>
          <Icon nombre="origen" size={16} color={c.primary} />
          <ThemedText numberOfLines={1} style={[s.chico, { color: c.primary, flexShrink: 1 }]}>
            {opciones.ubicacion || 'Toda Argentina'}
            {opciones.estado ? ` · ${opciones.estado}` : ''}
          </ThemedText>
          <Simbolo nombre="abajo" size={12} color={c.primary} />
        </Pressable>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.categorias}>
          {categorias.map((nombre) => {
            const valor = nombre === 'Todo' ? null : nombre;
            const activa = categoria === valor;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: activa }}
                key={nombre}
                style={s.categoria}
                onPress={() => setCategoria(valor)}>
                <View style={[s.circulo, { backgroundColor: activa ? c.primary : suave }]}>
                  <Simbolo nombre={nombre} color={activa ? c.onPrimary : c.primary} />
                </View>
                <ThemedText style={[s.etiqueta, { color: activa ? c.primary : c.text }]}>
                  {nombre}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {!!resultados.length && (
        <View style={[s.fila, s.orden]}>
          <ThemedText style={s.subtitulo}>
            {guardados
              ? 'Favoritos'
              : propios
                ? 'Mis publicaciones'
                : filtrando
                  ? 'Resultados'
                  : 'Publicaciones'}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={abrir} style={s.zona}>
            <ThemedText style={s.chico} themeColor="textSecondary">
              {ordenes[opciones.orden]}
            </ThemedText>
            <Simbolo nombre="abajo" size={12} color={c.textSecondary} />
          </Pressable>
        </View>
      )}
    </View>
  );
  const sinProductos = !filtrando && !guardados;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[s.flex, { backgroundColor: papel }]}>
      <View style={[s.fila, s.titulo]}>
        <ThemedText accessibilityRole="header" style={s.nombre}>
          Marketplace
        </ThemedText>
        {(['favoritos', 'propios'] as const).map((tipo) => (
          <Pressable
            key={tipo}
            accessibilityRole="button"
            accessibilityLabel={tipo === 'favoritos' ? 'Favoritos' : 'Mis publicaciones'}
            accessibilityState={{ selected: vista === tipo }}
            onPress={() => {
              limpiar();
              setVista(vista === tipo ? 'todos' : tipo);
            }}
            style={[s.atajo, { backgroundColor: vista === tipo ? c.primary : fondo }]}>
            <Icon
              nombre={tipo === 'favoritos' ? 'meGustaActivo' : 'market'}
              size={19}
              color={vista === tipo ? c.onPrimary : c.text}
            />
          </Pressable>
        ))}
      </View>
      <FlatList
        style={{ backgroundColor: fondo }}
        data={resultados}
        keyExtractor={(a) => a.id}
        numColumns={2}
        contentContainerStyle={s.lista}
        columnWrapperStyle={s.columnas}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={encabezado}
        renderItem={({ item, index }) => (
          <>
            <ArticuloCard
              articulo={item}
              favorito={favoritos.has(item.id)}
              alFavorito={() => alternar(item.id)}
            />
            {index % 2 === 0 && index === resultados.length - 1 && <View style={s.flex} />}
          </>
        )}
        ListEmptyComponent={
          <View style={s.vacio}>
            <MarketVacio />
            <ThemedText style={s.mensaje}>
              {filtrando
                ? 'No encontramos resultados'
                : guardados
                  ? 'Todavía no guardaste favoritos'
                  : propios
                    ? 'Todavía no publicaste nada'
                    : 'Sé el primero en publicar en tu zona'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={s.ayuda}>
              {filtrando
                ? 'Probá otra búsqueda o cambiá los filtros.'
                : guardados
                  ? 'Tocá el corazón de una publicación para guardarla.'
                  : 'Publicá gratis tu moto, repuestos o accesorios.'}
            </ThemedText>
            {sinProductos ? (
              accionVender
            ) : (
              <Button titulo="Ver todas las publicaciones" onPress={limpiar} />
            )}
          </View>
        }
      />
      {!!resultados.length && <View style={s.fab}>{accionVender}</View>}
      {edicion && (
        <Modal transparent animationType="fade" onRequestClose={cerrar}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={s.modal}>
            <Pressable
              accessibilityLabel="Cerrar filtros"
              accessibilityRole="button"
              onPress={cerrar}
              style={StyleSheet.absoluteFill}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={[s.panel, { backgroundColor: papel }]}
              contentContainerStyle={s.opciones}>
              <View style={s.fila}>
                <ThemedText style={s.subtitulo}>Filtros</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={12}
                  accessibilityLabel="Cancelar"
                  onPress={cerrar}>
                  <Icon nombre="cerrar" color={c.text} />
                </Pressable>
              </View>
              <ThemedText type="defaultBold">Ubicación</ThemedText>
              <TextInput
                accessibilityLabel="Barrio, ciudad o provincia"
                value={edicion.ubicacion}
                placeholder="Barrio, ciudad o provincia"
                placeholderTextColor={c.textSecondary}
                style={[s.campo, { color: c.text, borderColor: c.borderStrong }]}
                onChangeText={(ubicacion) => setEdicion({ ...edicion, ubicacion })}
              />
              <ThemedText type="defaultBold">Estado</ThemedText>
              <View style={s.grupo}>
                {([null, 'Nuevo', 'Usado'] as const).map((estado) => (
                  <Chip
                    key={estado ?? 'todos'}
                    texto={estado ?? 'Todos'}
                    seleccionado={edicion.estado === estado}
                    onPress={() => setEdicion({ ...edicion, estado })}
                  />
                ))}
              </View>
              <ThemedText type="defaultBold">Ordenar por</ThemedText>
              <View style={s.grupo}>
                {(Object.keys(ordenes) as Opciones['orden'][]).map((orden) => (
                  <Chip
                    key={orden}
                    texto={ordenes[orden]}
                    seleccionado={edicion.orden === orden}
                    onPress={() => setEdicion({ ...edicion, orden })}
                  />
                ))}
              </View>
              <Button
                titulo="Aplicar filtros"
                onPress={() => {
                  setOpciones({ ...edicion, ubicacion: edicion.ubicacion.trim() });
                  cerrar();
                }}
              />
              <Button
                titulo="Limpiar filtros"
                variante="texto"
                onPress={() => {
                  setOpciones(inicial);
                  setCategoria(null);
                  setBusqueda('');
                  cerrar();
                }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titulo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  nombre: { flex: 1, fontFamily: Fuentes.bold, fontSize: 28, lineHeight: 34, letterSpacing: -1 },
  atajo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: 94 },
  columnas: { paddingHorizontal: 14, gap: 12, marginBottom: 14 },
  cabecera: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  buscador: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    minHeight: 46,
  },
  input: { flex: 1, fontFamily: Fuentes.regular, fontSize: 15, paddingVertical: 10 },
  filtro: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  zona: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  categorias: { gap: 16, paddingTop: 2 },
  categoria: { alignItems: 'center', gap: 6, minWidth: 48 },
  circulo: {
    height: 46,
    width: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiqueta: { fontFamily: Fuentes.semibold, fontSize: 12, lineHeight: 16 },
  chico: { fontFamily: Fuentes.semibold, fontSize: 13, lineHeight: 18 },
  orden: { paddingHorizontal: 16, paddingVertical: 6 },
  subtitulo: {
    flex: 1,
    fontFamily: Fuentes.bold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.5,
  },
  vender: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 48,
    paddingHorizontal: 21,
    borderRadius: 30,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    boxShadow: '0 4px 14px #003a2733',
    borderRadius: 30,
  },
  vacio: { paddingTop: 32, paddingHorizontal: 24, alignItems: 'center', gap: 12 },
  mensaje: {
    fontFamily: Fuentes.bold,
    fontSize: 23,
    lineHeight: 27,
    letterSpacing: -0.6,
    maxWidth: 280,
    textAlign: 'center',
  },
  ayuda: { textAlign: 'center', maxWidth: 290, fontSize: 15, lineHeight: 21, marginBottom: 6 },
  modal: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#10261e70' },
  panel: {
    flexGrow: 0,
    maxHeight: '90%',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  opciones: { padding: 22, paddingBottom: 40, gap: 14 },
  campo: {
    fontFamily: Fuentes.regular,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
  },
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 6 },
});
