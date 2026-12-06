// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Las entradas de las funciones de Supabase corren en Deno (`npm:`, `Deno.serve`).
    ignores: ['dist/*', 'supabase/functions/*/index.ts'],
  },
]);
