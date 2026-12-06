/**
 * Los tipos globales de Expo (por ejemplo, los `import` de un `.css`, como el de
 * MapLibre en el mapa). `expo start` los suma en `expo-env.d.ts`, pero ese archivo
 * no va al repositorio y CI no arranca Expo: sin esta línea, `npm run typecheck`
 * anda en la computadora y falla en CI.
 */
/// <reference types="expo/types" />
