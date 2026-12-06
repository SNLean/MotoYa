import { describe, expect, it } from '@jest/globals';

import {
  anclasDe,
  estadoEnIndice,
  existeControl,
  SECCIONES_SPEC,
  slug,
  verificarDocs,
  type Problema,
} from '../verificar-docs';

/** Revisa notas armadas en memoria; `otros` son archivos que existen pero no son notas. */
function revisar(notas: Record<string, string>, otros: string[] = []): Problema[] {
  return verificarDocs(new Map(Object.entries(notas)), (ruta) => otros.includes(ruta));
}

const resumen = (problemas: Problema[]) =>
  problemas.map((p) => `${p.archivo}:${p.linea} ${p.regla}`);

const decision = (numero: string, propiedades = 'estado: Aceptada\nfecha: 2026-12-05') =>
  `---\ntipo: decision\n${propiedades}\n---\n# ${numero} — Algo\n`;

const punto = (grupo: string, estado: string, orden: number) =>
  `---\ntipo: roadmap\ngrupo: ${grupo}\nestado: ${estado}\norden: ${orden}\n---\n# Punto\n`;

describe('slug', () => {
  it('deja las letras con tilde y cambia los espacios por guiones, como GitHub', () => {
    expect(slug('Qué pasa al entrar')).toBe('qué-pasa-al-entrar');
  });

  it('saca la puntuación y el código, pero no colapsa los guiones', () => {
    expect(slug('2026-12-06 — Sin `glob` 7: se cierra')).toBe('2026-12-06--sin-glob-7-se-cierra');
  });

  it('usa el texto de los enlaces y saca el resaltado', () => {
    expect(slug('[Leerla](README.md) en **Obsidian**')).toBe('leerla-en-obsidian');
  });
});

describe('anclasDe', () => {
  it('numera los títulos repetidos e ignora los que están dentro de código', () => {
    const anclas = anclasDe('# Uno\n## Uno\n```\n# Falso\n```\n### Dos ##');
    expect([...anclas]).toEqual(['uno', 'uno-1', 'dos']);
  });
});

describe('estadoEnIndice', () => {
  it('lee casillas y columnas de estado', () => {
    expect(estadoEnIndice('- [x] [Algo](roadmap/algo.md)')).toBe('marcado');
    expect(estadoEnIndice('- [ ] [Algo](roadmap/algo.md)')).toBe('sin-marcar');
    expect(estadoEnIndice('| [1. Algo](roadmap/algo.md) | 🚧 En curso |')).toBe('En curso');
    expect(estadoEnIndice('- [Algo](roadmap/algo.md)')).toBeNull();
  });
});

describe('existeControl', () => {
  it('acepta los 93 controles del Anexo A y nada más', () => {
    expect(['5.1', '5.37', '6.8', '7.14', '8.10', '8.34'].every(existeControl)).toBe(true);
    expect(['5.0', '5.38', '6.9', '7.15', '8.35', '9.1', '5', 'A.5.1'].some(existeControl)).toBe(
      false,
    );
  });
});

describe('verificarDocs', () => {
  it('no avisa nada si los enlaces, las anclas y las propiedades están bien', () => {
    const problemas = revisar(
      {
        'README.md': [
          '# Índice',
          '[Qué pasa](cuentas.md#qué-pasa-al-entrar), [arriba](#índice), [CLAUDE](../CLAUDE.md),',
          '[web](https://obsidian.md) y [base](decisiones/decisiones.base).',
          'Ejemplo: `[texto](archivo.md)` y `[[Wikilinks]]`.',
          '```',
          '[[esto es código]] ==y esto== %%también%%',
          '```',
        ].join('\n'),
        'cuentas.md': '# Cuentas\n\n## Qué pasa al entrar\n',
      },
      ['../CLAUDE.md', 'decisiones/decisiones.base'],
    );
    expect(problemas).toEqual([]);
  });

  it('avisa los enlaces rotos y las anclas que no existen, con su renglón', () => {
    const problemas = revisar({
      'README.md': '# Índice\n\n[falta](no-existe.md)\n[ancla](cuentas.md#otra-cosa)',
      'cuentas.md': '# Cuentas',
    });
    expect(resumen(problemas)).toEqual(['README.md:3 enlace-roto', 'README.md:4 ancla-rota']);
  });

  it('cuenta los renglones del frontmatter en el número de renglón', () => {
    const problemas = revisar({ 'a.md': '---\ntipo: roadmap\n---\n# A\n[x](b.md)' }, []);
    expect(problemas.find((p) => p.regla === 'enlace-roto')?.linea).toBe(5);
  });

  it('avisa la sintaxis que solo entiende Obsidian fuera del código', () => {
    const problemas = revisar({
      'a.md':
        '[[Nota]]\n![[Imagen.png]]\nalgo ==resaltado==\n%% comentario %%\n%% de varios\nrenglones %%',
    });
    expect(resumen(problemas)).toEqual([
      'a.md:1 sintaxis-obsidian',
      'a.md:2 sintaxis-obsidian',
      'a.md:3 sintaxis-obsidian',
      'a.md:4 sintaxis-obsidian',
      'a.md:5 sintaxis-obsidian',
    ]);
  });

  it('avisa las propiedades mal escritas y los tipos desconocidos', () => {
    const problemas = revisar({
      'a.md': [
        '---',
        'tipo: decison',
        'etiquetas:',
        '  - una',
        'titulo: Algo: otra cosa',
        'tipo: roadmap',
        '---',
      ].join('\n'),
    });
    expect(resumen(problemas)).toEqual([
      'a.md:2 propiedades',
      'a.md:3 propiedades',
      'a.md:4 propiedades',
      'a.md:5 propiedades',
      'a.md:6 propiedades',
    ]);
  });

  it('avisa un frontmatter sin cerrar', () => {
    expect(resumen(revisar({ 'a.md': '---\ntipo: decision\n# A' }))).toEqual([
      'a.md:1 propiedades',
    ]);
  });

  describe('decisiones', () => {
    const indice = (...numeros: string[]) =>
      numeros.map((n) => `- [${n}](${n}-algo.md)`).join('\n');

    it('acepta decisiones completas, enlazadas en el índice, y la plantilla sin fecha', () => {
      const problemas = revisar({
        'decisiones/README.md': indice('0001', '0002'),
        'decisiones/0000-plantilla.md':
          '---\ntipo: decision\n# Propuesta | Aceptada | Reemplazada por 00XX\nestado: Propuesta\nfecha: AAAA-MM-DD\n---\n',
        'decisiones/0001-algo.md': decision(
          '0001',
          'estado: Reemplazada por 0002\nfecha: 2026-12-05',
        ),
        'decisiones/0002-algo.md': decision('0002'),
      });
      expect(problemas).toEqual([]);
    });

    it('avisa la que falta en el índice, la fecha inválida, el estado desconocido y el número repetido', () => {
      const problemas = revisar({
        'decisiones/README.md': indice('0001'),
        'decisiones/0001-algo.md': decision('0001', 'estado: Aprobada\nfecha: 2026-02-30'),
        'decisiones/0001-otra.md': decision('0001'),
        'decisiones/0003-algo.md': '# 0003 — Sin propiedades',
      });
      expect(resumen(problemas)).toEqual([
        'decisiones/0001-algo.md:3 decisiones',
        'decisiones/0001-algo.md:4 decisiones',
        'decisiones/0001-otra.md:1 decisiones',
        'decisiones/0001-otra.md:1 decisiones',
        'decisiones/0003-algo.md:1 decisiones',
      ]);
      expect(problemas[2].mensaje).toContain('0001-algo.md');
      expect(problemas[3].mensaje).toContain('No aparece');
    });
  });

  describe('roadmap', () => {
    const indice = [
      '# Roadmap',
      '| Etapa | Estado |',
      '| --- | --- |',
      '| [0. Base](roadmap/etapa-0.md) | ✅ Hecho |',
      '| [1. Supabase](roadmap/etapa-1.md) | 🚧 En curso |',
      '- [x] [Datos privados](roadmap/datos.md)',
      '- [ ] [RLS](roadmap/rls.md)',
    ].join('\n');
    const puntos = {
      'roadmap/etapa-0.md': punto('Etapas', 'Hecho', 0),
      'roadmap/etapa-1.md': punto('Etapas', 'En curso', 1),
      'roadmap/datos.md': punto('Seguridad técnica', 'Hecho', 1),
      'roadmap/rls.md': punto('Seguridad técnica', 'Pendiente', 2),
    };

    it('acepta puntos completos que figuran una vez en el índice con su estado', () => {
      expect(revisar({ 'roadmap.md': indice, ...puntos })).toEqual([]);
    });

    it('avisa cuando el estado del índice no coincide con el de la nota', () => {
      const problemas = revisar({
        'roadmap.md': indice,
        ...puntos,
        'roadmap/etapa-1.md': punto('Etapas', 'Hecho', 1),
        'roadmap/rls.md': punto('Seguridad técnica', 'Hecho', 2),
      });
      expect(resumen(problemas)).toEqual(['roadmap.md:5 roadmap', 'roadmap.md:7 roadmap']);
      expect(problemas[0].mensaje).toContain('como `En curso`');
      expect(problemas[1].mensaje).toContain('sin marcar');
    });

    it('avisa el punto que falta en el índice o aparece dos veces', () => {
      const problemas = revisar({
        'roadmap.md': `${indice}\n- [ ] [RLS otra vez](roadmap/rls.md)`,
        ...puntos,
        'roadmap/nuevo.md': punto('Ley y tiendas', 'Pendiente', 1),
      });
      expect(resumen(problemas)).toEqual([
        'roadmap/nuevo.md:1 roadmap',
        'roadmap/rls.md:1 roadmap',
      ]);
    });

    it('avisa grupo, estado y orden inválidos, el orden repetido y la nota sin tipo', () => {
      const problemas = revisar({
        'roadmap.md': `${indice}\n- [ ] [Otro](roadmap/otro.md)\n- [ ] [Suelta](roadmap/suelta.md)`,
        ...puntos,
        'roadmap/otro.md': '---\ntipo: roadmap\ngrupo: Varios\nestado: Hecha\norden: 1.5\n---\n',
        'roadmap/suelta.md': '# Sin propiedades',
        'roadmap/rls.md': punto('Seguridad técnica', 'Pendiente', 1),
      });
      // El estado inválido de `otro.md` lo avisa su nota; el índice no lo repite.
      expect(resumen(problemas)).toEqual([
        'roadmap/otro.md:3 roadmap',
        'roadmap/otro.md:4 roadmap',
        'roadmap/otro.md:5 roadmap',
        'roadmap/rls.md:5 roadmap',
        'roadmap/suelta.md:1 roadmap',
      ]);
    });

    it('no pide el índice si no hay puntos del roadmap', () => {
      expect(revisar({ 'README.md': '# Docs' })).toEqual([]);
    });
  });

  describe('specs', () => {
    /** Las siete secciones de una spec; la última, con las preguntas que se pasen. */
    const secciones = (preguntas = '- ¿Algo?') =>
      SECCIONES_SPEC.slice(0, -1)
        .map((s) => `## ${s}\n\n- Algo.\n`)
        .join('\n') + `\n## Preguntas abiertas\n\n${preguntas}\n`;
    const conSpec = (spec: string, cuerpo = secciones()) =>
      `---\ntipo: roadmap\ngrupo: Etapas\nestado: Pendiente\norden: 1\nspec: ${spec}\n---\n# Punto\n\n${cuerpo}`;
    const revisarSpec = (punto: string, otras: Record<string, string> = {}) =>
      revisar({
        'roadmap.md': '# Roadmap\n- [ ] [Punto](roadmap/punto.md)',
        'roadmap/punto.md': punto,
        ...otras,
      });

    it('acepta un borrador con preguntas, una spec lista sin preguntas y la plantilla', () => {
      expect(revisarSpec(conSpec('Borrador'))).toEqual([]);
      expect(revisarSpec(conSpec('Lista', secciones('Ninguna.')))).toEqual([]);
      expect(
        revisar({
          'plantillas/spec-del-roadmap.md': `---\nspec: Borrador\n---\n${secciones('- …')}`,
        }),
      ).toEqual([]);
    });

    it('avisa el valor desconocido, las secciones que faltan y la spec fuera del roadmap', () => {
      const problemas = revisarSpec(
        conSpec('Terminada', secciones().replace('## Casos', '## Casos de uso')),
        { 'README.md': '---\nspec: Borrador\n---\n# Docs' },
      );
      expect(resumen(problemas)).toEqual([
        'README.md:2 spec',
        'roadmap/punto.md:6 spec',
        'roadmap/punto.md:6 spec',
      ]);
      expect(problemas[1].mensaje).toContain('Borrador, Lista');
      expect(problemas[2].mensaje).toContain('faltan secciones: Casos.');
    });

    it('avisa una spec lista que todavía tiene preguntas abiertas, en el renglón de la sección', () => {
      const punto = conSpec('Lista');
      const linea = punto.split('\n').indexOf('## Preguntas abiertas') + 1;
      expect(resumen(revisarSpec(punto))).toEqual([`roadmap/punto.md:${linea} spec`]);
    });
  });

  describe('sgsi', () => {
    /** Una nota con estas propiedades, en este orden: la primera queda en el renglón 2. */
    const nota = (propiedades: Record<string, string>) =>
      `---\n${Object.entries(propiedades)
        .map(([clave, valor]) => `${clave}: ${valor}`)
        .join('\n')}\n---\n# Nota\n`;
    const proveedor = {
      tipo: 'proveedor',
      servicio: 'Base de datos',
      datos: '"Nombre, mail"',
      region: 'Brasil',
      transferencia: 'Pendiente',
      certificaciones: '"ISO/IEC 27001, SOC 2 Type 2"',
      contrato: 'Pendiente',
      revisado: '2026-12-06',
    };
    const dato = {
      tipo: 'dato-personal',
      donde: 'Tabla perfiles',
      proveedores: '"Supabase, AWS"',
      visibilidad: 'Solo la persona',
      finalidad: 'Identificar la cuenta',
      conservacion: 'Mientras exista la cuenta',
      obligatorio: 'Sí',
      sensible: 'No',
      'base-legal': 'Por decidir',
      revisado: '2026-12-06',
    };
    const riesgo = {
      tipo: 'riesgo',
      probabilidad: '2',
      impacto: '3',
      tratamiento: 'Reducir',
      controles: '"5.15, 8.3"',
      estado: 'Pendiente',
      revisado: '2026-12-06',
    };
    const indice = [
      '# SGSI',
      '- [Supabase](proveedores/supabase.md)',
      '- [AWS](proveedores/aws.md)',
      '- [DNI](datos-personales/dni.md)',
      '- [RLS](riesgos/rls.md)',
    ].join('\n');
    const revisarRegistros = (cambios: Record<string, string> = {}) =>
      revisar({
        'sgsi/README.md': indice,
        'sgsi/proveedores/supabase.md': nota(proveedor),
        'sgsi/proveedores/aws.md': nota(proveedor),
        'sgsi/datos-personales/dni.md': nota(dato),
        'sgsi/riesgos/rls.md': nota(riesgo),
        ...cambios,
      });

    it('acepta notas completas de los tres registros, enlazadas en el índice', () => {
      expect(revisarRegistros()).toEqual([]);
    });

    it('acepta `Ninguno` en los proveedores de un dato y en los controles de un riesgo aceptado', () => {
      const problemas = revisarRegistros({
        'sgsi/datos-personales/dni.md': nota({ ...dato, proveedores: 'Ninguno' }),
        'sgsi/riesgos/rls.md': nota({ ...riesgo, tratamiento: 'Aceptar', controles: 'Ninguno' }),
      });
      expect(problemas).toEqual([]);
    });

    it('avisa la nota fuera de su carpeta y la nota de la carpeta sin su tipo', () => {
      const problemas = revisarRegistros({
        'riesgos/suelto.md': nota(riesgo),
        'sgsi/riesgos/sin-tipo.md': '# Sin propiedades',
        'sgsi/proveedores/otro-tipo.md': nota(riesgo),
      });
      expect(resumen(problemas)).toEqual([
        'riesgos/suelto.md:1 sgsi',
        'sgsi/proveedores/otro-tipo.md:1 sgsi',
        'sgsi/riesgos/sin-tipo.md:1 sgsi',
      ]);
      expect(problemas[0].mensaje).toContain('van en `sgsi/riesgos/`');
      expect(problemas[1].mensaje).toContain('llevan `tipo: proveedor`');
    });

    it('avisa la propiedad que falta, el valor desconocido, el nivel fuera de rango y la fecha inválida', () => {
      const sinEstado: Record<string, string> = {
        ...riesgo,
        probabilidad: '4',
        tratamiento: 'Mitigar',
        revisado: '2026-13-01',
      };
      delete sinEstado.estado;
      const problemas = revisarRegistros({ 'sgsi/riesgos/rls.md': nota(sinEstado) });
      expect(resumen(problemas)).toEqual([
        'sgsi/riesgos/rls.md:1 sgsi',
        'sgsi/riesgos/rls.md:3 sgsi',
        'sgsi/riesgos/rls.md:5 sgsi',
        'sgsi/riesgos/rls.md:7 sgsi',
      ]);
      expect(problemas[0].mensaje).toContain('`estado`');
      expect(problemas[2].mensaje).toContain('Reducir, Aceptar, Evitar, Compartir');
    });

    it('avisa los controles que no existen, el riesgo sin controles y los controles sin comillas', () => {
      const problemas = revisarRegistros({
        'sgsi/README.md': `${indice}\n- [Otro](riesgos/otro.md)\n- [Número](riesgos/numero.md)`,
        'sgsi/riesgos/rls.md': nota({ ...riesgo, controles: '"5.38, 8.3, 9.1"' }),
        'sgsi/riesgos/otro.md': nota({ ...riesgo, controles: 'Ninguno' }),
        'sgsi/riesgos/numero.md': nota({ ...riesgo, controles: '8.10' }),
      });
      expect(resumen(problemas)).toEqual([
        'sgsi/riesgos/numero.md:6 sgsi',
        'sgsi/riesgos/otro.md:6 sgsi',
        'sgsi/riesgos/rls.md:6 sgsi',
      ]);
      expect(problemas[0].mensaje).toContain('entre comillas');
      expect(problemas[1].mensaje).toContain('al menos un control');
      expect(problemas[2].mensaje).toContain('5.38, 9.1');
    });

    it('avisa el proveedor de un dato que no tiene nota en el registro', () => {
      const problemas = revisarRegistros({
        'sgsi/datos-personales/dni.md': nota({ ...dato, proveedores: '"supabase, Mapbox"' }),
      });
      expect(resumen(problemas)).toEqual(['sgsi/datos-personales/dni.md:4 sgsi']);
      expect(problemas[0].mensaje).toContain(': Mapbox.');
    });

    it('avisa la nota que falta en el índice', () => {
      const problemas = revisarRegistros({ 'sgsi/proveedores/expo.md': nota(proveedor) });
      expect(resumen(problemas)).toEqual(['sgsi/proveedores/expo.md:1 sgsi']);
      expect(problemas[0].mensaje).toContain('sgsi/README.md');
    });
  });
});
