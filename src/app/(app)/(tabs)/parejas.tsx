import { Redirect } from 'expo-router';

// La pestaña está deshabilitada; un enlace directo vuelve al inicio.
export default function Parejas() {
  return <Redirect href="/(app)/(tabs)" />;
}
