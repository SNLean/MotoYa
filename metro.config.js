// Configuración de Metro: la de Expo, con la caché de transformaciones dentro de esta copia.
//
// Expo la guarda por defecto en la carpeta temporal del sistema (`metro-cache`), una sola para
// todas las copias del proyecto (la carpeta principal y cada worktree de `.claude/worktrees/`).
// Los componentes `'use dom'` llevan en su código transformado la ruta absoluta del archivo, así
// que una copia reusaba lo que había transformado otra y el mapa fallaba con
// `Unable to resolve "./../../../../../../src/components/mapa/mapa-de-paradas.tsx"`.
// Ver `metro.config.js` en docs/desarrollo.md (Archivos de configuración).
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// En los builds de EAS, Expo usa su propia caché de build (`EXPO_METRO_CACHE_*`): se deja igual.
const usaLaCacheDeBuild =
  process.env.EXPO_METRO_CACHE_RESTORE_DIR && process.env.EXPO_METRO_CACHE_OUTPUT_DIR;

if (!usaLaCacheDeBuild) {
  // Misma clase de almacén que elige Expo, solo cambia la carpeta.
  const AlmacenDeExpo = config.cacheStores[0].constructor;
  config.cacheStores = [
    new AlmacenDeExpo({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
  ];
}

module.exports = config;
