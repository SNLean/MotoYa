// TypeScript 6 ya no suma solo los tipos de `@types/`: los de Node llegan con `expo`.
/// <reference types="node" />
/**
 * Dibuja el ícono de MotoYa, la Y dada vuelta que hace el saludo motoquero
 * (docs/identidad-visual.md), y genera todos los archivos que usa la app:
 * los PNG de `assets/images/`, el ícono de iOS (`assets/expo.icon/`) y el
 * dibujo en SVG de `assets/marca/` para usarlo fuera de la app.
 *
 * Este archivo es el original: para cambiar el ícono se cambia acá y se
 * vuelve a correr. Nunca se edita un PNG a mano.
 *
 * Uso: `npm run iconos`.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const VERDE_TALLER = '#0F6B45';
export const LIMA_CHALECO = '#C6EC3F';

/** La Y en una grilla de 100 × 100: el brazo y los dos dedos. */
const TRAZO = 'M50 18V47M50 47 33 79M50 47 67 79';
const GROSOR = 15;
/** Girada para que los dedos apunten abajo a la izquierda, como el saludo con la mano izquierda. */
const GIRO = 'rotate(25 50 50)';

type Simbolo = {
  color?: string;
  /** Sombra plana del mismo dibujo, negra al 20 %. Va solo en los tamaños grandes. */
  sombra?: boolean;
  /** Tamaño respecto de la grilla, desde el centro (1 = como en el ícono de la app). */
  escala?: number;
};

/** El dibujo de la Y, sin fondo, en la grilla de 100 × 100. */
export function simbolo({ color = LIMA_CHALECO, sombra = false, escala = 1 }: Simbolo = {}) {
  const linea = (atributos: string) =>
    `<path d="${TRAZO}" fill="none" stroke-width="${GROSOR}" stroke-linecap="round" stroke-linejoin="round" ${atributos}/>`;
  const dibujo = [
    sombra ? linea('stroke="#000" stroke-opacity=".2" transform="translate(1.5 2.5)"') : '',
    linea(`stroke="${color}"`),
  ].join('');
  const tamano = escala === 1 ? '' : `translate(50 50) scale(${escala}) translate(-50 -50) `;
  return `<g transform="${tamano}${GIRO}">${dibujo}</g>`;
}

type Lienzo = {
  /** Lado del archivo en píxeles. */
  lado: number;
  /** Color de fondo; sin fondo queda transparente. */
  fondo?: string;
  /** Puntas redondeadas del fondo, en la grilla de 100 (23 ≈ 22 % del lado). */
  redondeo?: number;
};

/** Un SVG cuadrado con el contenido dibujado en la grilla de 100 × 100. */
export function lienzo(contenido: string, { lado, fondo, redondeo = 0 }: Lienzo) {
  const base = fondo
    ? `<rect width="100" height="100"${redondeo ? ` rx="${redondeo}"` : ''} fill="${fondo}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 100 100">${base}${contenido}</svg>\n`;
}

/**
 * En Android el ícono adaptable recorta 72 de los 108 dp del lienzo. Achicando
 * el dibujo a 72/108 queda del mismo tamaño que en los otros íconos y dentro
 * de la zona segura (el círculo de 66 dp).
 */
const ESCALA_ANDROID = 72 / 108;

/** Cada archivo que se genera: ruta desde la raíz del proyecto → SVG. */
export function archivos(): Record<string, string> {
  return {
    // El ícono general (Android viejo, web y Expo Go): lleno hasta el borde, el sistema le pone la forma.
    'assets/images/icon.png': lienzo(simbolo({ sombra: true }), {
      lado: 1024,
      fondo: VERDE_TALLER,
    }),
    // Android: el fondo verde lo pone `backgroundColor` en app.json.
    'assets/images/android-icon-foreground.png': lienzo(
      simbolo({ sombra: true, escala: ESCALA_ANDROID }),
      { lado: 432 },
    ),
    'assets/images/android-icon-monochrome.png': lienzo(
      simbolo({ color: '#FFFFFF', escala: ESCALA_ANDROID }),
      { lado: 432 },
    ),
    // Pantalla de carga: el fondo verde lo pone el plugin de expo-splash-screen.
    'assets/images/splash-icon.png': lienzo(simbolo({ sombra: true }), { lado: 512 }),
    'assets/images/favicon.png': lienzo(simbolo(), {
      lado: 48,
      fondo: VERDE_TALLER,
      redondeo: 23,
    }),
    // iOS (Icon Composer): el fondo es el relleno de icon.json y el dibujo, una capa.
    'assets/expo.icon/Assets/saludo.svg': lienzo(simbolo(), { lado: 1024 }),
    // Para usar fuera de la app (prensa, tiendas, carteles).
    'assets/marca/icono.svg': lienzo(simbolo({ sombra: true }), {
      lado: 1024,
      fondo: VERDE_TALLER,
      redondeo: 23,
    }),
    'assets/marca/simbolo.svg': lienzo(simbolo(), { lado: 1024 }),
  };
}

/** `#0F6B45` → `srgb:0.05882,0.41961,0.27059,1.00000`, como lo escribe Icon Composer. */
export function colorIconComposer(hex: string) {
  const canales = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(5));
  return `srgb:${canales.join(',')},1.00000`;
}

/** La descripción del ícono de iOS: fondo verde lleno y la Y como única capa. */
export function iconJson() {
  return {
    fill: { solid: colorIconComposer(VERDE_TALLER) },
    groups: [
      {
        layers: [{ 'image-name': 'saludo.svg', name: 'saludo' }],
        shadow: { kind: 'neutral', opacity: 0.5 },
        translucency: { enabled: false, value: 0.5 },
      },
    ],
    'supported-platforms': { circles: ['watchOS'], squares: 'shared' },
  };
}

async function main() {
  const { Resvg } = (await import('@resvg/resvg-js')).default;
  // Se borran las capas del ícono de ejemplo de Expo.
  rmSync('assets/expo.icon/Assets', { recursive: true, force: true });
  rmSync('assets/images/android-icon-background.png', { force: true });

  for (const [ruta, svg] of Object.entries(archivos())) {
    mkdirSync(path.dirname(ruta), { recursive: true });
    const contenido = ruta.endsWith('.png') ? new Resvg(svg).render().asPng() : svg;
    writeFileSync(ruta, contenido);
    console.log(`  ${ruta}`);
  }
  writeFileSync('assets/expo.icon/icon.json', `${JSON.stringify(iconJson(), null, 2)}\n`);
  console.log('  assets/expo.icon/icon.json');
}

// Corre solo desde la terminal (`node scripts/generar-iconos.ts`), no cuando lo importan las pruebas.
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/generar-iconos.ts')) void main();
