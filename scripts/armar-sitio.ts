/**
 * Arma las páginas de la landing (`sitio/`) desde `sitio-fuente/` (`npm run sitio:armar`,
 * decisión docs/decisiones/0024). Junta la plantilla común con el contenido de cada página, le pone
 * sus metadatos y sus datos estructurados (las preguntas frecuentes salen de la propia página), y
 * escribe también `sitio/sitemap.xml`. Lo armado se sube al repositorio: el servidor copia `sitio/`
 * tal cual, sin armar nada. Una prueba comprueba que lo subido esté al día con la fuente.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export type Pagina = {
  id: string;
  /** Dirección pública, con barra al final (`/ruta-en-moto/`). Sin ella, la página no se publica en una dirección propia (la 404). */
  ruta?: string;
  /** Archivo de salida dentro de `sitio/`, si no sale de la ruta (`404.html`). */
  archivo?: string;
  /** Nombre en la ruta de migas («Inicio › …»). */
  miga?: string;
  titulo: string;
  descripcion: string;
  ogTitulo: string;
  ogDescripcion: string;
  /** Fecha del último cambio de contenido, para el `sitemap.xml` (AAAA-MM-DD). */
  actualizada?: string;
  /** Datos estructurados extra (solo la portada: organización, sitio y app). */
  datos?: Record<string, unknown>[];
  /** Fuera de los buscadores y del `sitemap.xml` (la 404). */
  noIndexar?: boolean;
};

export type Fuente = {
  sitio: string;
  plantilla: string;
  paginas: Pagina[];
  contenidos: Record<string, string>;
};

/** Escapa un texto para ponerlo dentro de un atributo o de un elemento HTML. */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Saca las etiquetas y las entidades comunes de un pedazo de HTML, para usarlo como texto plano. */
export function textoPlano(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Las preguntas frecuentes visibles de una página (`.faq__item` con su `h3` y su respuesta). */
export function preguntasDe(contenido: string): { pregunta: string; respuesta: string }[] {
  const items = contenido.matchAll(
    /<div class="faq__item"><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/div>/g,
  );
  return [...items].map((m) => ({ pregunta: textoPlano(m[1]), respuesta: textoPlano(m[2]) }));
}

/** El archivo de salida de una página, relativo a `sitio/`. */
export function archivoDe(pagina: Pagina): string {
  if (pagina.archivo) return pagina.archivo;
  if (!pagina.ruta) throw new Error(`La página ${pagina.id} no tiene ruta ni archivo.`);
  return pagina.ruta === '/' ? 'index.html' : `${pagina.ruta.replace(/^\/|\/$/g, '')}/index.html`;
}

function datosDe(fuente: Fuente, pagina: Pagina, contenido: string): Record<string, unknown>[] {
  const url = pagina.ruta ? fuente.sitio + pagina.ruta : undefined;
  const datos: Record<string, unknown>[] = [...(pagina.datos ?? [])];
  if (pagina.ruta && pagina.ruta !== '/') {
    datos.push({
      '@type': 'WebPage',
      '@id': `${url}#pagina`,
      url,
      name: pagina.titulo,
      description: pagina.descripcion,
      inLanguage: 'es-AR',
      isPartOf: { '@id': `${fuente.sitio}/#sitio` },
    });
    datos.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${fuente.sitio}/` },
        { '@type': 'ListItem', position: 2, name: pagina.miga ?? pagina.titulo, item: url },
      ],
    });
  }
  const preguntas = preguntasDe(contenido);
  if (preguntas.length > 0) {
    datos.push({
      '@type': 'FAQPage',
      mainEntity: preguntas.map((p) => ({
        '@type': 'Question',
        name: p.pregunta,
        acceptedAnswer: { '@type': 'Answer', text: p.respuesta },
      })),
    });
  }
  return datos.map((d) => ({ '@context': 'https://schema.org', ...d }));
}

/** Los momentos de la skill de diseño que usa el contenido, para precargarlos (`data-moment="…"`). */
function precargasDe(contenido: string): string {
  const ids = [...new Set([...contenido.matchAll(/data-moment="([a-z-]+)"/g)].map((m) => m[1]))];
  if (ids.length === 0) return '';
  return [
    '<link rel="modulepreload" href="/assets/moments/moments.js">',
    '<link rel="modulepreload" href="/assets/moments/lib.js">',
    ...ids.map((id) => `<link rel="modulepreload" href="/assets/moments/${id}/moment.js">`),
  ]
    .map((l) => l + '\n')
    .join('');
}

/** Marca en el menú la palabra de la página en la que estás (`aria-current="page"`). */
function marcarActual(html: string, pagina: Pagina): string {
  if (!pagina.ruta || pagina.ruta === '/') return html;
  return html.replaceAll(
    `<a class="nav__link" href="${pagina.ruta}">`,
    `<a class="nav__link" href="${pagina.ruta}" aria-current="page">`,
  );
}

/** Arma una página completa. */
export function armarPagina(fuente: Fuente, pagina: Pagina): string {
  const contenido = fuente.contenidos[pagina.id];
  if (contenido === undefined) throw new Error(`Falta sitio-fuente/paginas/${pagina.id}.html`);
  const url = pagina.ruta ? fuente.sitio + pagina.ruta : `${fuente.sitio}/`;
  // Dentro de <script> no puede aparecer «</»: cortaría el bloque.
  const datos = JSON.stringify(datosDe(fuente, pagina, contenido), null, 1).replace(/<\//g, '<\\/');
  const valores: Record<string, string> = {
    titulo: escaparHtml(pagina.titulo),
    descripcion: escaparHtml(pagina.descripcion),
    'og-titulo': escaparHtml(pagina.ogTitulo),
    'og-descripcion': escaparHtml(pagina.ogDescripcion),
    url: escaparHtml(url),
    robots: pagina.noIndexar ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    canonical:
      pagina.ruta && !pagina.noIndexar ? `<link rel="canonical" href="${escaparHtml(url)}">\n` : '',
    precargas: precargasDe(contenido),
    datos,
    contenido: contenido.replace(/\s+$/, ''),
  };
  const html = fuente.plantilla.replace(/\{\{([a-z-]+)\}\}/g, (_, clave: string) => {
    if (!(clave in valores)) throw new Error(`La plantilla pide {{${clave}}}, que no existe.`);
    return valores[clave];
  });
  return marcarActual(html, pagina);
}

/** El mapa del sitio con las páginas indexables. */
export function armarSitemap(fuente: Fuente): string {
  const urls = fuente.paginas
    .filter((p) => p.ruta && !p.noIndexar)
    .map(
      (p) =>
        `  <url>\n    <loc>${fuente.sitio}${p.ruta}</loc>\n` +
        (p.actualizada ? `    <lastmod>${p.actualizada}</lastmod>\n` : '') +
        '  </url>\n',
    )
    .join('');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!-- Generado por scripts/armar-sitio.ts desde sitio-fuente/paginas.json (docs/landing.md#buscadores). -->\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls +
    '</urlset>\n'
  );
}

/** Todo lo que se arma: archivo (relativo a `sitio/`) y su contenido. */
export function armarSitio(fuente: Fuente): Map<string, string> {
  const salida = new Map<string, string>();
  for (const pagina of fuente.paginas) salida.set(archivoDe(pagina), armarPagina(fuente, pagina));
  salida.set('sitemap.xml', armarSitemap(fuente));
  return salida;
}

/** Lee `sitio-fuente/` desde la raíz del repo. */
export function leerFuente(raiz = '.'): Fuente {
  const dir = join(raiz, 'sitio-fuente');
  const lf = (archivo: string) => readFileSync(archivo, 'utf8').replace(/\r\n/g, '\n');
  const { sitio, paginas } = JSON.parse(lf(join(dir, 'paginas.json'))) as {
    sitio: string;
    paginas: Pagina[];
  };
  const contenidos = Object.fromEntries(
    paginas.map((p) => [p.id, lf(join(dir, 'paginas', `${p.id}.html`))]),
  );
  return { sitio, plantilla: lf(join(dir, 'plantilla.html')), paginas, contenidos };
}

function main() {
  for (const [archivo, contenido] of armarSitio(leerFuente())) {
    const destino = join('sitio', archivo);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, contenido);
    console.log(`armado sitio/${archivo}`);
  }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/armar-sitio.ts')) main();
