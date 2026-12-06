/**
 * El Babel de Expo para todo, menos para MapLibre (docs/mapa-y-ubicacion.md, Errores conocidos).
 *
 * En los componentes DOM, el preset de Expo pasa todo a JavaScript viejo (clases
 * incluidas) y agrega funciones auxiliares arriba de cada archivo. MapLibre arma
 * sus hilos de trabajo copiando dos de sus funciones como texto, sin esas
 * auxiliares: en el iPhone los hilos se caían al arrancar («Can't find variable:
 * _wrapNativeSuper») y sin ellos no se dibujan las calles. Su archivo ya viene
 * compilado para navegadores, así que Metro lo usa tal cual.
 *
 * Va como función y no como RegExp: al arrancar, Expo carga esta configuración
 * sin nombre de archivo para su caché, y Babel no acepta una RegExp sin archivo.
 */
const MAPLIBRE = /node_modules[\\/]maplibre-gl[\\/]dist[\\/]/;

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    ignore: [(archivo) => typeof archivo === 'string' && MAPLIBRE.test(archivo)],
  };
};
