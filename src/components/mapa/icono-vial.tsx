import { Image } from 'expo-image';
import type { TipoAlerta } from '@/lib/alertas-viales';

// Pictogramas locales con el mismo trazo en Android, iOS y web.
const dibujos: Record<TipoAlerta, string> = {
  control: `<circle cx="24" cy="27" r="15" fill="#ffc896"/>
    <path d="M9 20 5 13Q24 -3 43 13L39 20Z" fill="#2389dd"/>
    <path d="M9 19H39L36 24Q24 28 12 24Z" fill="#32435a"/>
    <path d="M21 10h6v4l-3 2-3-2Z" fill="#ffcf36" stroke-width="1.5"/>
    <path d="M17 29h1m12 0h1m-11 5q4 4 8 0" fill="none"/>`,
  calle: `<rect x="9" y="9" width="30" height="30" rx="4" transform="rotate(45 24 24)" fill="#ffcb22"/>
    <path d="M10 26h6l5 5 5-5h12M26 26l-5-5 5-6" fill="none"/>`,
  accidente: `<g fill="#1cbf88" transform="rotate(14 12 24)"><path d="M3 31V20l4-7h10l4 8v10Z"/><path d="M4 21h17M7 31v4m10-4v4"/></g>
    <g fill="#319cfa" transform="rotate(-14 36 24)"><path d="M27 31V20l4-7h10l4 8v10Z"/><path d="M27 21h17m-13 10v4m10-4v4"/></g>
    <path d="M24 9 28 18 37 15 33 24 42 28 31 31 32 40 24 34 16 40 17 31 6 28 15 24 11 15 20 18Z" fill="#ff792a" stroke-width="2"/>
    <path d="m24 18 3 6 5 3-6 1-2 5-2-5-6-1 5-3Z" fill="white" stroke="none"/>`,
  robo: `<circle cx="24" cy="26" r="16" fill="#ffce9d"/>
    <path d="M8 22q16-6 32 0v9q-7 7-16 0-9 7-16 0Z" fill="#414856"/>
    <path d="M14 26h5m10 0h5" stroke="white"/>
    <path d="M8 18Q9 5 24 5t16 13" fill="#969da9"/>
    <rect x="5" y="15" width="38" height="8" rx="3" fill="#c2c8d1"/>
    <path d="M14 16v6m10-6v6m10-6v6M22 37h4"/>`,
  cierre: `<path d="M10 22v18m28-18v18M5 40h10m18 0h10"/>
    <rect x="3" y="10" width="42" height="18" rx="4" fill="white"/>
    <path d="m5 22 8-10h7L9 26H5Zm13 4 11-14h7L25 26Zm16 0 9-11v8l-2 3Z" stroke="none" fill="#f54539"/>`,
};
export function IconoVial({ tipo }: { tipo: TipoAlerta }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48"><g stroke="#191c21" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${dibujos[tipo]}</g></svg>`;
  return (
    <Image
      source={{ uri: `data:image/svg+xml;base64,${btoa(svg)}` }}
      style={{ width: 46, height: 46 }}
      accessible={false}
    />
  );
}
