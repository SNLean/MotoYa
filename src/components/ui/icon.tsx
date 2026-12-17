import { type AndroidSymbol, type SFSymbol, SymbolView } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

type ParIcono = { ios: SFSymbol; android: AndroidSymbol };

/** Íconos de la app: SF Symbols en iOS y Material Symbols en Android y web. */
const ICONOS = {
  notificaciones: { ios: 'bell', android: 'notifications' },
  silenciado: { ios: 'bell.slash.fill', android: 'notifications_off' },
  opcionesChat: { ios: 'ellipsis', android: 'more_horiz' },
  archivarChat: { ios: 'archivebox.fill', android: 'archive' },
  bloquearChat: { ios: 'nosign', android: 'block' },
  reportarChat: { ios: 'flag.fill', android: 'flag' },
  configuracion: { ios: 'gearshape', android: 'settings' },
  inicio: { ios: 'house.fill', android: 'home' },
  trabajo: { ios: 'briefcase.fill', android: 'work' },
  market: { ios: 'storefront.fill', android: 'storefront' },
  mapa: { ios: 'map.fill', android: 'map' },
  ruta: { ios: 'point.topleft.down.to.point.bottomright.curvepath.fill', android: 'route' },
  miUbicacion: { ios: 'location.fill', android: 'my_location' },
  subir: { ios: 'chevron.up', android: 'keyboard_arrow_up' },
  bajar: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  moto: { ios: 'motorcycle', android: 'two_wheeler' },
  aPie: { ios: 'figure.walk', android: 'directions_walk' },
  chats: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  perfil: { ios: 'person.crop.circle.fill', android: 'account_circle' },
  meGusta: { ios: 'heart', android: 'favorite_border' },
  meGustaActivo: { ios: 'heart.fill', android: 'favorite' },
  comentar: { ios: 'bubble.left', android: 'chat_bubble_outline' },
  compartir: { ios: 'arrow.2.squarepath', android: 'repeat' },
  privado: { ios: 'paperplane', android: 'send' },
  externo: { ios: 'arrow.up.right.square', android: 'open_in_new' },
  guardar: { ios: 'bookmark', android: 'bookmark_border' },
  guardado: { ios: 'bookmark.fill', android: 'bookmark' },
  enviar: { ios: 'paperplane.fill', android: 'send' },
  agregar: { ios: 'plus', android: 'add' },
  siguiente: { ios: 'chevron.right', android: 'chevron_right' },
  atras: { ios: 'chevron.left', android: 'chevron_left' },
  invertir: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  ubicacionActual: { ios: 'circle.inset.filled', android: 'radio_button_checked' },
  agregarAmigo: { ios: 'person.badge.plus', android: 'person_add' },
  amigos: { ios: 'person.2.fill', android: 'group' },
  grupo: { ios: 'person.3.fill', android: 'groups' },
  check: { ios: 'checkmark', android: 'check' },
  checkCirculo: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  cerrar: { ios: 'xmark', android: 'close' },
  editar: { ios: 'pencil', android: 'edit' },
  paquete: { ios: 'shippingbox.fill', android: 'inventory_2' },
  origen: { ios: 'mappin.and.ellipse', android: 'location_on' },
  destino: { ios: 'flag.checkered', android: 'flag' },
  buscar: { ios: 'magnifyingglass', android: 'search' },
  salir: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  candado: { ios: 'lock.fill', android: 'lock' },
  etiqueta: { ios: 'tag.fill', android: 'sell' },
  repuestos: { ios: 'wrench.and.screwdriver.fill', android: 'build' },
  indumentaria: { ios: 'tshirt.fill', android: 'checkroom' },
  accesorios: { ios: 'bag.fill', android: 'shopping_bag' },
  dni: { ios: 'person.text.rectangle', android: 'badge' },
  galeria: { ios: 'photo.on.rectangle', android: 'photo_library' },
  camara: { ios: 'camera.fill', android: 'photo_camera' },
  borrar: { ios: 'trash', android: 'delete' },
} as const satisfies Record<string, ParIcono>;

export type NombreIcono = keyof typeof ICONOS;

type Props = {
  nombre: NombreIcono;
  color: ColorValue;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function Icon({ nombre, color, size = 22, style }: Props) {
  const { ios, android } = ICONOS[nombre];
  return (
    <SymbolView name={{ ios, android, web: android }} tintColor={color} size={size} style={style} />
  );
}
