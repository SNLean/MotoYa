/**
 * Cliente de Supabase. La URL y la clave pública salen de `.env.local`
 * (ver `.env.example`). Sin esas variables, `supabase` es `null` y la app
 * funciona en "modo de prueba": el registro crea un perfil solo en el teléfono.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { almacenamientoDeSesion } from '@/lib/almacenamiento';
import { completarCriptoWeb } from '@/lib/cripto-web';

// Antes del cliente: sin esto, en el teléfono el PKCE sale con `Math.random()`
// y sin hash (ver `cripto-web.ts`).
completarCriptoWeb();

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const clavePublica = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && clavePublica
    ? createClient(url, clavePublica, {
        auth: {
          // En el teléfono, cifrada (ver `almacenamiento.ts`). En la web no hay
          // almacenamiento seguro y la sesión tiene que verse desde otra pestaña
          // (los enlaces del mail se abren en una nueva), así que va a `localStorage`.
          storage: Platform.OS === 'web' ? AsyncStorage : almacenamientoDeSesion,
          autoRefreshToken: true,
          persistSession: true,
          // En la web, Google vuelve a la app con `?code=` en la dirección.
          detectSessionInUrl: Platform.OS === 'web',
          // PKCE: el inicio con Google devuelve un código de un solo uso.
          flowType: 'pkce',
        },
      })
    : null;

export const supabaseConfigurado = supabase !== null;

// En el teléfono, la sesión se renueva solo mientras la app está abierta.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
