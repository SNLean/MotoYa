import { describe, expect, it } from '@jest/globals';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  archivoDe,
  armarSitio,
  escaparHtml,
  leerFuente,
  preguntasDe,
  textoPlano,
} from '../armar-sitio';

const fuente = leerFuente();
const armado = armarSitio(fuente);
const indexables = fuente.paginas.filter((p) => p.ruta && !p.noIndexar);
const lf = (texto: string) => texto.replace(/\r\n/g, '\n');

/** Los bloques de datos estructurados de una página armada. */
function datosDe(html: string): Record<string, unknown>[] {
  const bloque = html.match(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/);
  if (!bloque) throw new Error('La página no tiene datos estructurados.');
  return JSON.parse(bloque[1]) as Record<string, unknown>[];
}

describe('funciones del generador', () => {
  it('escapa el HTML de los atributos', () => {
    expect(escaparHtml('a "b" <c> & d')).toBe('a &quot;b&quot; &lt;c&gt; &amp; d');
  });

  it('saca etiquetas y entidades para el texto plano', () => {
    expect(textoPlano('Se pide <a href="/x">en línea</a> &amp; listo.\n')).toBe(
      'Se pide en línea & listo.',
    );
  });

  it('lee las preguntas frecuentes visibles', () => {
    const html =
      '<div class="faq__item"><h3>¿Uno?</h3><p>Sí, <b>uno</b>.</p></div>\n' +
      '<div class="faq__item"><h3>¿Dos?</h3><p>No.</p></div>';
    expect(preguntasDe(html)).toEqual([
      { pregunta: '¿Uno?', respuesta: 'Sí, uno.' },
      { pregunta: '¿Dos?', respuesta: 'No.' },
    ]);
  });

  it('pone cada página en su archivo', () => {
    expect(
      archivoDe({
        id: 'a',
        ruta: '/',
        titulo: '',
        descripcion: '',
        ogTitulo: '',
        ogDescripcion: '',
      }),
    ).toBe('index.html');
    expect(
      archivoDe({
        id: 'a',
        ruta: '/ruta-en-moto/',
        titulo: '',
        descripcion: '',
        ogTitulo: '',
        ogDescripcion: '',
      }),
    ).toBe('ruta-en-moto/index.html');
    expect(
      archivoDe({
        id: 'a',
        archivo: '404.html',
        titulo: '',
        descripcion: '',
        ogTitulo: '',
        ogDescripcion: '',
      }),
    ).toBe('404.html');
  });
});

describe('el sitio armado', () => {
  it('está al día con sitio-fuente/ (correr npm run sitio:armar)', () => {
    for (const [archivo, contenido] of armado) {
      const ruta = join('sitio', archivo);
      expect(existsSync(ruta)).toBe(true);
      expect(lf(readFileSync(ruta, 'utf8'))).toBe(contenido);
    }
  });

  it('cada página tiene un título de hasta 60 caracteres y una descripción de hasta 160, sin repetir', () => {
    const titulos = new Set<string>();
    const descripciones = new Set<string>();
    for (const pagina of fuente.paginas) {
      expect(pagina.titulo.length).toBeLessThanOrEqual(60);
      expect(pagina.descripcion.length).toBeLessThanOrEqual(160);
      titulos.add(pagina.titulo);
      descripciones.add(pagina.descripcion);
    }
    expect(titulos.size).toBe(fuente.paginas.length);
    expect(descripciones.size).toBe(fuente.paginas.length);
  });

  it('el sitemap lista las páginas indexables, cada una con su canonical', () => {
    const sitemap = armado.get('sitemap.xml') ?? '';
    const enSitemap = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(enSitemap).toEqual(indexables.map((p) => fuente.sitio + p.ruta));
    for (const pagina of indexables) {
      const html = armado.get(archivoDe(pagina)) ?? '';
      expect(html).toContain(`<link rel="canonical" href="${fuente.sitio}${pagina.ruta}">`);
      expect(html).toContain('<meta name="robots" content="index, follow');
    }
  });

  it('la 404 no se indexa ni tiene canonical', () => {
    const html = armado.get('404.html') ?? '';
    expect(html).toContain('<meta name="robots" content="noindex, follow">');
    expect(html).not.toContain('rel="canonical"');
  });

  it('las preguntas de los datos estructurados son las mismas que se ven', () => {
    for (const pagina of fuente.paginas) {
      const visibles = preguntasDe(fuente.contenidos[pagina.id]);
      const faq = datosDe(armado.get(archivoDe(pagina)) ?? '').find(
        (d) => d['@type'] === 'FAQPage',
      ) as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] } | undefined;
      if (visibles.length === 0) {
        expect(faq).toBeUndefined();
        continue;
      }
      expect(faq?.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
        visibles.map((v) => [v.pregunta, v.respuesta]),
      );
    }
  });

  it('las páginas por tema tienen su ruta de migas y la portada sus datos de la app', () => {
    for (const pagina of indexables) {
      const tipos = datosDe(armado.get(archivoDe(pagina)) ?? '').map((d) => d['@type']);
      if (pagina.ruta === '/')
        expect(tipos).toEqual(
          expect.arrayContaining(['Organization', 'WebSite', 'MobileApplication']),
        );
      else expect(tipos).toEqual(expect.arrayContaining(['WebPage', 'BreadcrumbList']));
    }
  });

  it('una página con datos por completar ([NOMBRE], [CUIT]…) no se indexa', () => {
    const pendiente = /\[[A-ZÁÉÍÓÚÑ ]{3,}\]/;
    for (const pagina of fuente.paginas) {
      if (pendiente.test(fuente.contenidos[pagina.id])) expect(pagina.noIndexar).toBe(true);
    }
  });

  it('las páginas legales existen y el pie de todas lleva a ellas', () => {
    for (const ruta of ['/privacidad/', '/terminos/', '/eliminar-cuenta/']) {
      expect(fuente.paginas.some((p) => p.ruta === ruta)).toBe(true);
      for (const [archivo, html] of armado) {
        if (archivo.endsWith('.html')) expect(html).toContain(`<a href="${ruta}">`);
      }
    }
  });

  it('mantiene el alcance del lanzamiento en el contenido y los metadatos', () => {
    for (const html of armado.values()) {
      expect(html).not.toMatch(/\b(viajes?|envíos?|parejas?)\b|apps\.apple\.com|play\.google\.com/i);
    }
    const politica = armado.get('privacidad/index.html');
    expect(politica).toContain('Estados Unidos (us-east-1)');
    expect(politica).not.toMatch(/Frankfurt|Alemania/i);
  });

  it('no lleva código incrustado (la política de contenido del servidor lo bloquea)', () => {
    for (const [archivo, html] of armado) {
      if (!archivo.endsWith('.html')) continue;
      for (const etiqueta of html.match(/<script\b[^>]*>/g) ?? []) {
        expect(/\bsrc=|type="application\/ld\+json"/.test(etiqueta)).toBe(true);
      }
      expect(html).not.toMatch(/\son[a-z]+="/);
    }
  });

  it('cada enlace interno lleva a algo que existe', () => {
    for (const [archivo, html] of armado) {
      if (!archivo.endsWith('.html')) continue;
      for (const [, enlace] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        const href = enlace.split(/[?#]/, 1)[0];
        const destino = href.endsWith('/')
          ? join('sitio', href, 'index.html')
          : join('sitio', href);
        expect(existsSync(destino)).toBe(true);
      }
    }
  });
});
