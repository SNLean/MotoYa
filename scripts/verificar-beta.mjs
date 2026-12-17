// Evita distribuir por accidente una beta en modo demo o sin el servicio de historias.
const distribuible = ['production', 'beta', 'preview'].includes(process.env.EAS_BUILD_PROFILE);
if (distribuible && process.env.EXPO_PUBLIC_BETA !== 'true') {
  throw new Error('El lanzamiento requiere EXPO_PUBLIC_BETA=true para ocultar Viajes y Parejas.');
}
if (distribuible || process.env.EXPO_PUBLIC_BETA === 'true') {
  for (const nombre of ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_HISTORIAS_URL']) {
    const valor = process.env[nombre]?.trim();
    if (!valor || !/^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(valor) || !URL.canParse(valor)) {
      throw new Error(`Beta: configurá ${nombre} con el origen HTTPS del servicio.`);
    }
  }
  if (!process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Beta: falta EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
  }
}
