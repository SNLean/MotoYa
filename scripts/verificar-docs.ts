// TypeScript 6 ya no suma solo los tipos de `@types/`: los de Node llegan con `expo`.
/// <reference types="node" />
/**
 * Revisa que la documentación de `docs/` se lea bien en GitHub y en Obsidian:
 * enlaces y anclas que existen, nada de sintaxis que solo entiende Obsidian,
 * propiedades bien escritas, el índice de decisiones y del roadmap al día,
 * las specs de los puntos del roadmap completas y los registros del SGSI
 * con valores válidos.
 *
 * Uso: `npm run docs:check` (también corre en el CI). Termina con error si
 * encuentra algún problema.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type Regla =
  | 'enlace-roto'
  | 'ancla-rota'
  | 'sintaxis-obsidian'
  | 'propiedades'
  | 'decisiones'
  | 'roadmap'
  | 'spec'
  | 'sgsi';

export type Problema = {
  /** Ruta relativa a `docs/`, con `/`. */
  archivo: string;
  linea: number;
  regla: Regla;
  mensaje: string;
};

/** Notas de `docs/`: ruta relativa a `docs/` (con `/`) → contenido, con saltos de línea `\n`. */
export type Notas = Map<string, string>;

/** Dice si existe un archivo o carpeta, con la ruta relativa a `docs/` (puede empezar con `../`). */
export type Existe = (ruta: string) => boolean;

export const GRUPOS_ROADMAP = [
  'Etapas',
  'Ley y tiendas',
  'Seguridad técnica',
  'SGSI y certificación',
];
export const ESTADOS_ROADMAP = ['Hecho', 'En curso', 'Pendiente'];
export const ESTADOS_SPEC = ['Borrador', 'Lista'];
/** Las secciones (`## …`) que lleva toda spec, en `roadmap.md#specs`. */
export const SECCIONES_SPEC = [
  'Qué hace',
  'Casos',
  'Fuera de alcance',
  'Datos que toca',
  'Controles ISO y ley',
  'Cómo se prueba',
  'Preguntas abiertas',
];

// Registros del SGSI (`sgsi/`): los valores que acepta cada propiedad, en `sgsi/README.md`.
export const TRANSFERENCIAS = ['Adecuada', 'Con garantías', 'Pendiente', 'No aplica'];
export const CONTRATOS = ['DPA', 'Subencargado', 'Solo términos', 'Pendiente', 'No aplica'];
export const VISIBILIDADES = ['Solo la persona', 'Participantes', 'Comunidad', 'Nadie'];
export const BASES_LEGALES = [
  'Consentimiento',
  'Relación contractual',
  'Obligación legal',
  'Por decidir',
];
export const TRATAMIENTOS = ['Reducir', 'Aceptar', 'Evitar', 'Compartir'];
/** Cuántos controles tiene cada tema del Anexo A de ISO/IEC 27001:2022: 93 en total. */
const CONTROLES_POR_TEMA = new Map([
  ['5', 37],
  ['6', 8],
  ['7', 14],
  ['8', 34],
]);

/** Texto libre, una fecha `AAAA-MM-DD`, un nivel (entero de 1 a 3) o uno de los valores de la lista. */
type Valor = 'texto' | 'fecha' | 'nivel' | string[];
type Registro = { carpeta: string; propiedades: Record<string, Valor> };

/** Cada registro del SGSI: su `tipo`, su carpeta y sus propiedades obligatorias. */
export const REGISTROS_SGSI = new Map<string, Registro>([
  [
    'proveedor',
    {
      carpeta: 'sgsi/proveedores',
      propiedades: {
        servicio: 'texto',
        datos: 'texto',
        region: 'texto',
        transferencia: TRANSFERENCIAS,
        certificaciones: 'texto',
        contrato: CONTRATOS,
        revisado: 'fecha',
      },
    },
  ],
  [
    'dato-personal',
    {
      carpeta: 'sgsi/datos-personales',
      propiedades: {
        donde: 'texto',
        proveedores: 'texto',
        visibilidad: VISIBILIDADES,
        finalidad: 'texto',
        conservacion: 'texto',
        obligatorio: ['Sí', 'No'],
        sensible: ['Sí', 'No', 'Puede'],
        'base-legal': BASES_LEGALES,
        revisado: 'fecha',
      },
    },
  ],
  [
    'riesgo',
    {
      carpeta: 'sgsi/riesgos',
      propiedades: {
        probabilidad: 'nivel',
        impacto: 'nivel',
        tratamiento: TRATAMIENTOS,
        controles: 'texto',
        estado: ESTADOS_ROADMAP,
        revisado: 'fecha',
      },
    },
  ],
]);

const ESTADO_DECISION = /^(Propuesta|Aceptada|Reemplazada por \d{4})$/;
const TIPOS = ['decision', 'roadmap', ...REGISTROS_SGSI.keys()];
const PLANTILLA_DECISION = 'decisiones/0000-plantilla.md';
const INDICE_DECISIONES = 'decisiones/README.md';
const INDICE_ROADMAP = 'roadmap.md';
const PLANTILLA_SPEC = 'plantillas/spec-del-roadmap.md';
const INDICE_SGSI = 'sgsi/README.md';

type Propiedad = { valor: string | number; linea: number };

type Nota = {
  propiedades: Map<string, Propiedad>;
  cuerpo: string;
  /** Renglones que ocupa el frontmatter (el cuerpo empieza en el renglón siguiente). */
  desplazamiento: number;
};

type Enlace = { ruta: string; ancla: string | null; linea: number };

// ---------------------------------------------------------------------------
// Piezas sueltas

const enBlanco = (texto: string) => texto.replace(/[^\n]/g, ' ');

/** Tapa los bloques de código (```` ``` ```` o `~~~`) sin mover los renglones. */
export function sinBloquesDeCodigo(texto: string): string {
  let cerca: string | null = null;
  return texto
    .split('\n')
    .map((linea) => {
      const apertura = /^ {0,3}(`{3,}|~{3,})/.exec(linea)?.[1];
      if (cerca === null) {
        if (!apertura) return linea;
        cerca = apertura;
        return enBlanco(linea);
      }
      const cierra =
        apertura &&
        apertura[0] === cerca[0] &&
        apertura.length >= cerca.length &&
        /^ {0,3}(`{3,}|~{3,})\s*$/.test(linea);
      if (cierra) cerca = null;
      return enBlanco(linea);
    })
    .join('\n');
}

/** Tapa los bloques de código y el código en línea (`así`) sin mover renglones ni columnas. */
export function sinCodigo(texto: string): string {
  return sinBloquesDeCodigo(texto).replace(/(`+)[^\n]*?\1/g, enBlanco);
}

/** El ancla que GitHub le da a un título: `Qué pasa al entrar` → `qué-pasa-al-entrar`. */
export function slug(titulo: string): string {
  return titulo
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/** Las anclas de los títulos de una nota, con `-1`, `-2`… para los repetidos, como GitHub. */
export function anclasDe(cuerpo: string): Set<string> {
  const vistas = new Map<string, number>();
  const anclas = new Set<string>();
  for (const linea of sinBloquesDeCodigo(cuerpo).split('\n')) {
    const titulo = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(linea)?.[1];
    if (!titulo) continue;
    const base = slug(titulo);
    const veces = vistas.get(base) ?? 0;
    vistas.set(base, veces + 1);
    anclas.add(veces === 0 ? base : `${base}-${veces}`);
  }
  return anclas;
}

function numeroDeLinea(texto: string, posicion: number): number {
  let linea = 1;
  for (let i = 0; i < posicion; i++) if (texto[i] === '\n') linea++;
  return linea;
}

/** `AAAA-MM-DD`, y una fecha que existe: `2026-02-30` y `2026-13-01` no pasan. */
function esFecha(valor: string | number | undefined): boolean {
  const texto = String(valor ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
}

/** Los valores de una propiedad de texto separados por comas. `Ninguno` es la lista vacía. */
function listaDe(valor: string | number): string[] {
  const texto = String(valor).trim();
  if (texto === 'Ninguno') return [];
  return texto
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Si el número de control existe en el Anexo A: `5.15` sí, `5.38` y `9.1` no. */
export function existeControl(numero: string): boolean {
  const partes = /^([5-8])\.(\d{1,2})$/.exec(numero);
  if (!partes) return false;
  const control = Number(partes[2]);
  return control >= 1 && control <= (CONTROLES_POR_TEMA.get(partes[1]) ?? 0);
}

function valorDe(crudo: string): string | number {
  const entreComillas = /^(['"])(.*)\1$/.exec(crudo);
  if (entreComillas) return entreComillas[2];
  if (/^-?\d+(\.\d+)?$/.test(crudo)) return Number(crudo);
  return crudo;
}

/**
 * Lee el frontmatter. Solo acepta renglones `clave: valor` (y comentarios con `#`):
 * es todo lo que usa `docs/`, y así un error de formato no pasa desapercibido.
 */
export function leerNota(texto: string): {
  nota: Nota;
  errores: { linea: number; mensaje: string }[];
} {
  const errores: { linea: number; mensaje: string }[] = [];
  const propiedades = new Map<string, Propiedad>();
  const renglones = texto.split('\n');
  if (renglones[0] !== '---') {
    return { nota: { propiedades, cuerpo: texto, desplazamiento: 0 }, errores };
  }
  const cierre = renglones.indexOf('---', 1);
  if (cierre === -1) {
    errores.push({ linea: 1, mensaje: 'El frontmatter no se cierra con `---`.' });
    return { nota: { propiedades, cuerpo: texto, desplazamiento: 0 }, errores };
  }
  for (let i = 1; i < cierre; i++) {
    const renglon = renglones[i];
    if (renglon.trim() === '' || /^\s*#/.test(renglon)) continue;
    const par = /^([A-Za-z_][\w-]*):(?:[ \t]+(.*))?$/.exec(renglon);
    if (!par) {
      errores.push({
        linea: i + 1,
        mensaje: `Renglón del frontmatter que no es \`clave: valor\`: "${renglon.trim()}".`,
      });
      continue;
    }
    const [, clave, resto = ''] = par;
    const crudo = resto.trim();
    if (crudo === '') {
      errores.push({
        linea: i + 1,
        mensaje: `\`${clave}\` no tiene valor (las listas y los textos de varios renglones no están soportados).`,
      });
      continue;
    }
    if (!/^['"]/.test(crudo) && /: |^[[\]{}&*!|>%@`]| #/.test(crudo)) {
      errores.push({
        linea: i + 1,
        mensaje: `El valor de \`${clave}\` no se lee bien como YAML: ponelo entre comillas.`,
      });
      continue;
    }
    if (propiedades.has(clave)) {
      errores.push({ linea: i + 1, mensaje: `\`${clave}\` está repetida.` });
      continue;
    }
    propiedades.set(clave, { valor: valorDe(crudo), linea: i + 1 });
  }
  return {
    nota: {
      propiedades,
      cuerpo: renglones.slice(cierre + 1).join('\n'),
      desplazamiento: cierre + 1,
    },
    errores,
  };
}

/** Los enlaces Markdown relativos de una nota (los de código y los externos no cuentan). */
export function enlacesDe(archivo: string, nota: Nota): Enlace[] {
  const enlaces: Enlace[] = [];
  const texto = sinCodigo(nota.cuerpo);
  for (const m of texto.matchAll(/!?\[[^\]\n]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    const destino = m[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(destino)) continue;
    const [crudo, ancla = null] = destino.split('#') as [string, string?];
    const ruta = decodificar(crudo);
    enlaces.push({
      ruta:
        ruta === ''
          ? archivo
          : path.posix.normalize(path.posix.join(path.posix.dirname(archivo), ruta)),
      ancla: ancla === null ? null : decodificar(ancla),
      linea: nota.desplazamiento + numeroDeLinea(texto, m.index ?? 0),
    });
  }
  return enlaces;
}

/** `%20` → espacio. Si el texto no se puede decodificar, queda como está (y se avisa si no existe). */
function decodificar(texto: string): string {
  try {
    return decodeURIComponent(texto);
  } catch {
    return texto;
  }
}

// ---------------------------------------------------------------------------
// La revisión

export function verificarDocs(notas: Notas, existe: Existe): Problema[] {
  const problemas: Problema[] = [];
  const avisar = (archivo: string, linea: number, regla: Regla, mensaje: string) =>
    problemas.push({ archivo, linea, regla, mensaje });

  const leidas = new Map<string, Nota>();
  for (const [archivo, texto] of notas) {
    const { nota, errores } = leerNota(texto);
    leidas.set(archivo, nota);
    for (const e of errores) avisar(archivo, e.linea, 'propiedades', e.mensaje);
  }

  const anclas = new Map<string, Set<string>>();
  const anclasDeNota = (archivo: string) => {
    let conjunto = anclas.get(archivo);
    if (!conjunto) {
      conjunto = anclasDe(leidas.get(archivo)?.cuerpo ?? '');
      anclas.set(archivo, conjunto);
    }
    return conjunto;
  };

  const enlaces = new Map<string, Enlace[]>();
  for (const [archivo, nota] of leidas) {
    const lista = enlacesDe(archivo, nota);
    enlaces.set(archivo, lista);

    // Enlaces y anclas.
    for (const e of lista) {
      if (!leidas.has(e.ruta) && !existe(e.ruta)) {
        avisar(
          archivo,
          e.linea,
          'enlace-roto',
          `El enlace a \`${e.ruta}\` no lleva a ningún archivo.`,
        );
        continue;
      }
      if (
        e.ancla !== null &&
        leidas.has(e.ruta) &&
        !anclasDeNota(e.ruta).has(e.ancla.toLowerCase())
      ) {
        avisar(
          archivo,
          e.linea,
          'ancla-rota',
          `\`${e.ruta}\` no tiene un título con el ancla \`#${e.ancla}\`.`,
        );
      }
    }

    // Sintaxis que GitHub no muestra.
    const texto = sinCodigo(nota.cuerpo);
    const prohibidas: [RegExp, string][] = [
      [/!?\[\[[^\n]*?\]\]/g, 'wikilink o nota incrustada (usar `[texto](archivo.md)`)'],
      [/==[^=\n]+==/g, 'resaltado con `==`'],
      [/%%[\s\S]*?(?:%%|$)/g, 'comentario con `%%`'],
    ];
    for (const [patron, descripcion] of prohibidas) {
      for (const m of texto.matchAll(patron)) {
        const linea = nota.desplazamiento + numeroDeLinea(texto, m.index ?? 0);
        avisar(
          archivo,
          linea,
          'sintaxis-obsidian',
          `Sintaxis que solo entiende Obsidian: ${descripcion}.`,
        );
      }
    }

    // Tipo de nota.
    const tipo = nota.propiedades.get('tipo');
    if (tipo && !TIPOS.includes(String(tipo.valor))) {
      avisar(
        archivo,
        tipo.linea,
        'propiedades',
        `\`tipo: ${tipo.valor}\` no es un tipo conocido (${TIPOS.join(', ')}).`,
      );
    }
  }

  verificarDecisiones(leidas, enlaces, avisar);
  verificarRoadmap(leidas, enlaces, avisar);
  verificarSpecs(leidas, avisar);
  verificarSgsi(leidas, enlaces, avisar);
  return problemas.sort((a, b) => a.archivo.localeCompare(b.archivo) || a.linea - b.linea);
}

type Avisar = (archivo: string, linea: number, regla: Regla, mensaje: string) => void;

function verificarDecisiones(
  leidas: Map<string, Nota>,
  enlaces: Map<string, Enlace[]>,
  avisar: Avisar,
) {
  const enlazadas = new Set((enlaces.get(INDICE_DECISIONES) ?? []).map((e) => e.ruta));
  const numeros = new Map<string, string>();
  for (const [archivo, nota] of leidas) {
    const numero = /^decisiones\/(\d{4})-[^/]+\.md$/.exec(archivo)?.[1];
    const tipo = nota.propiedades.get('tipo')?.valor;
    if (!numero) {
      if (tipo === 'decision') {
        avisar(
          archivo,
          1,
          'decisiones',
          'Las decisiones van en `decisiones/`, con el nombre `NNNN-titulo.md`.',
        );
      }
      continue;
    }
    if (tipo !== 'decision') {
      avisar(archivo, 1, 'decisiones', 'Falta `tipo: decision` en el frontmatter.');
      continue;
    }
    const estado = nota.propiedades.get('estado');
    if (!estado || !ESTADO_DECISION.test(String(estado.valor))) {
      avisar(
        archivo,
        estado?.linea ?? 1,
        'decisiones',
        '`estado` tiene que ser `Propuesta`, `Aceptada` o `Reemplazada por NNNN`.',
      );
    }
    if (archivo === PLANTILLA_DECISION) continue;

    const fecha = nota.propiedades.get('fecha');
    if (!esFecha(fecha?.valor)) {
      avisar(
        archivo,
        fecha?.linea ?? 1,
        'decisiones',
        '`fecha` tiene que ser una fecha `AAAA-MM-DD`.',
      );
    }
    const otra = numeros.get(numero);
    if (otra) avisar(archivo, 1, 'decisiones', `El número ${numero} ya lo usa \`${otra}\`.`);
    else numeros.set(numero, archivo);
    if (!enlazadas.has(archivo)) {
      avisar(archivo, 1, 'decisiones', `No aparece en \`${INDICE_DECISIONES}\`.`);
    }
  }
}

function verificarRoadmap(
  leidas: Map<string, Nota>,
  enlaces: Map<string, Enlace[]>,
  avisar: Avisar,
) {
  const puntos = new Map<string, Nota>();
  const ordenes = new Map<string, string>();
  for (const [archivo, nota] of leidas) {
    const enCarpeta = /^roadmap\/[^/]+\.md$/.test(archivo);
    const esPunto = nota.propiedades.get('tipo')?.valor === 'roadmap';
    if (enCarpeta && !esPunto)
      avisar(archivo, 1, 'roadmap', 'Falta `tipo: roadmap` en el frontmatter.');
    if (esPunto && !enCarpeta)
      avisar(archivo, 1, 'roadmap', 'Los puntos del roadmap van en `roadmap/`.');
    if (!esPunto) continue;
    puntos.set(archivo, nota);

    const grupo = nota.propiedades.get('grupo');
    if (!grupo || !GRUPOS_ROADMAP.includes(String(grupo.valor))) {
      avisar(
        archivo,
        grupo?.linea ?? 1,
        'roadmap',
        `\`grupo\` tiene que ser uno de: ${GRUPOS_ROADMAP.join(', ')}.`,
      );
    }
    const estado = nota.propiedades.get('estado');
    if (!estado || !ESTADOS_ROADMAP.includes(String(estado.valor))) {
      avisar(
        archivo,
        estado?.linea ?? 1,
        'roadmap',
        `\`estado\` tiene que ser uno de: ${ESTADOS_ROADMAP.join(', ')}.`,
      );
    }
    const orden = nota.propiedades.get('orden');
    if (
      !orden ||
      typeof orden.valor !== 'number' ||
      !Number.isInteger(orden.valor) ||
      orden.valor < 0
    ) {
      avisar(
        archivo,
        orden?.linea ?? 1,
        'roadmap',
        '`orden` tiene que ser un número entero desde 0.',
      );
    } else if (grupo) {
      const clave = `${grupo.valor}#${orden.valor}`;
      const otra = ordenes.get(clave);
      if (otra)
        avisar(
          archivo,
          orden.linea,
          'roadmap',
          `\`orden: ${orden.valor}\` ya lo usa \`${otra}\` en el mismo grupo.`,
        );
      else ordenes.set(clave, archivo);
    }
  }
  if (puntos.size === 0) return;

  const indice = leidas.get(INDICE_ROADMAP);
  if (!indice) {
    avisar(
      INDICE_ROADMAP,
      1,
      'roadmap',
      'Hay puntos en `roadmap/` pero falta el índice `roadmap.md`.',
    );
    return;
  }
  const renglones = indice.cuerpo.split('\n');
  const apariciones = new Map<string, number>();
  for (const e of enlaces.get(INDICE_ROADMAP) ?? []) {
    const punto = puntos.get(e.ruta);
    if (!punto) continue;
    apariciones.set(e.ruta, (apariciones.get(e.ruta) ?? 0) + 1);
    const renglon = renglones[e.linea - indice.desplazamiento - 1] ?? '';
    const enIndice = estadoEnIndice(renglon);
    const estado = String(punto.propiedades.get('estado')?.valor ?? '');
    const coincide =
      enIndice === 'marcado'
        ? estado === 'Hecho'
        : enIndice === 'sin-marcar'
          ? estado !== 'Hecho'
          : enIndice === estado;
    if (enIndice === null) {
      avisar(
        INDICE_ROADMAP,
        e.linea,
        'roadmap',
        `El renglón de \`${e.ruta}\` no muestra su estado (casilla o columna de estado).`,
      );
    } else if (!coincide) {
      avisar(
        INDICE_ROADMAP,
        e.linea,
        'roadmap',
        `\`${e.ruta}\` tiene \`estado: ${estado}\`, pero acá figura ${describirEstado(enIndice)}.`,
      );
    }
  }
  for (const archivo of puntos.keys()) {
    const veces = apariciones.get(archivo) ?? 0;
    if (veces !== 1) {
      avisar(
        archivo,
        1,
        'roadmap',
        `Tiene que aparecer una vez en \`${INDICE_ROADMAP}\` y aparece ${veces}.`,
      );
    }
  }
}

/**
 * Specs de los puntos del roadmap (y su plantilla): `spec` con un valor conocido, las siete
 * secciones, y ninguna pregunta abierta si la spec está `Lista`.
 */
function verificarSpecs(leidas: Map<string, Nota>, avisar: Avisar) {
  for (const [archivo, nota] of leidas) {
    const spec = nota.propiedades.get('spec');
    if (!spec) continue;
    const esPunto = nota.propiedades.get('tipo')?.valor === 'roadmap';
    if (!esPunto && archivo !== PLANTILLA_SPEC) {
      avisar(
        archivo,
        spec.linea,
        'spec',
        'La propiedad `spec` es solo para los puntos del roadmap.',
      );
      continue;
    }
    if (!ESTADOS_SPEC.includes(String(spec.valor))) {
      avisar(
        archivo,
        spec.linea,
        'spec',
        `\`spec\` tiene que ser uno de: ${ESTADOS_SPEC.join(', ')}.`,
      );
    }
    const secciones = seccionesDe(nota.cuerpo);
    const faltan = SECCIONES_SPEC.filter((s) => !secciones.has(s));
    if (faltan.length > 0) {
      avisar(archivo, spec.linea, 'spec', `A la spec le faltan secciones: ${faltan.join(', ')}.`);
    }
    const preguntas = secciones.get('Preguntas abiertas');
    if (spec.valor === 'Lista' && preguntas && preguntas.items > 0) {
      avisar(
        archivo,
        nota.desplazamiento + preguntas.linea,
        'spec',
        'Una spec `Lista` no puede tener preguntas abiertas: respondelas o volvé a `Borrador`.',
      );
    }
  }
}

/** Títulos de nivel 2 (`## …`) fuera del código, con su renglón en el cuerpo y cuántos ítems de lista tiene cada sección. */
function seccionesDe(cuerpo: string): Map<string, { linea: number; items: number }> {
  const secciones = new Map<string, { linea: number; items: number }>();
  let actual: { linea: number; items: number } | null = null;
  sinBloquesDeCodigo(cuerpo)
    .split('\n')
    .forEach((renglon, i) => {
      const titulo = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(renglon);
      if (titulo) {
        actual = null;
        if (titulo[1] === '##') {
          actual = { linea: i + 1, items: 0 };
          secciones.set(titulo[2], actual);
        }
      } else if (actual && /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(renglon)) {
        actual.items++;
      }
    });
  return secciones;
}

/**
 * Registros del SGSI: cada nota en la carpeta de su tipo, con sus propiedades y valores
 * válidos, controles que existen en el Anexo A, proveedores con nota propia y enlazada
 * en el índice `sgsi/README.md`.
 */
function verificarSgsi(leidas: Map<string, Nota>, enlaces: Map<string, Enlace[]>, avisar: Avisar) {
  const enlazadas = new Set((enlaces.get(INDICE_SGSI) ?? []).map((e) => e.ruta));
  const proveedores = new Set<string>();
  for (const [archivo, nota] of leidas) {
    if (nota.propiedades.get('tipo')?.valor === 'proveedor')
      proveedores.add(path.posix.basename(archivo, '.md').toLowerCase());
  }

  for (const [archivo, nota] of leidas) {
    const tipo = String(nota.propiedades.get('tipo')?.valor ?? '');
    const carpeta = path.posix.dirname(archivo);
    const deLaCarpeta = [...REGISTROS_SGSI].find(([, r]) => r.carpeta === carpeta)?.[0];
    if (deLaCarpeta && deLaCarpeta !== tipo) {
      avisar(archivo, 1, 'sgsi', `Las notas de \`${carpeta}/\` llevan \`tipo: ${deLaCarpeta}\`.`);
      continue;
    }
    const registro = REGISTROS_SGSI.get(tipo);
    if (!registro) continue;
    if (!deLaCarpeta) {
      avisar(
        archivo,
        1,
        'sgsi',
        `Las notas con \`tipo: ${tipo}\` van en \`${registro.carpeta}/\`.`,
      );
      continue;
    }

    for (const [clave, valor] of Object.entries(registro.propiedades)) {
      const propiedad = nota.propiedades.get(clave);
      if (!propiedad) {
        avisar(archivo, 1, 'sgsi', `Falta la propiedad \`${clave}\`.`);
        continue;
      }
      const problema = problemaDeValor(propiedad.valor, valor);
      if (problema) avisar(archivo, propiedad.linea, 'sgsi', `\`${clave}\` ${problema}.`);
    }

    const controles = nota.propiedades.get('controles');
    if (tipo === 'riesgo' && controles) {
      if (typeof controles.valor === 'number') {
        avisar(
          archivo,
          controles.linea,
          'sgsi',
          '`controles` va entre comillas, como `"8.10"`: sin comillas, YAML lo lee como un número.',
        );
      } else {
        const lista = listaDe(controles.valor);
        const noExisten = lista.filter((c) => !existeControl(c));
        if (noExisten.length > 0) {
          avisar(
            archivo,
            controles.linea,
            'sgsi',
            `Estos controles no existen en el Anexo A: ${noExisten.join(', ')}.`,
          );
        }
        if (lista.length === 0 && nota.propiedades.get('tratamiento')?.valor !== 'Aceptar') {
          avisar(
            archivo,
            controles.linea,
            'sgsi',
            'Un riesgo que no se acepta necesita al menos un control que lo trate.',
          );
        }
      }
    }

    const deDato = nota.propiedades.get('proveedores');
    if (tipo === 'dato-personal' && deDato) {
      const sinNota = listaDe(deDato.valor).filter((p) => !proveedores.has(p.toLowerCase()));
      if (sinNota.length > 0) {
        avisar(
          archivo,
          deDato.linea,
          'sgsi',
          `Estos proveedores no tienen nota en \`${REGISTROS_SGSI.get('proveedor')?.carpeta}/\`: ${sinNota.join(', ')}.`,
        );
      }
    }

    if (!enlazadas.has(archivo)) {
      avisar(archivo, 1, 'sgsi', `No aparece en \`${INDICE_SGSI}\`.`);
    }
  }
}

/** Qué tiene de malo un valor para lo que pide su propiedad, o `null` si está bien. */
function problemaDeValor(valor: string | number, pide: Valor): string | null {
  if (pide === 'texto') return null;
  if (pide === 'fecha') return esFecha(valor) ? null : 'tiene que ser una fecha `AAAA-MM-DD`';
  if (pide === 'nivel') {
    return typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= 3
      ? null
      : 'tiene que ser 1, 2 o 3';
  }
  return pide.includes(String(valor)) ? null : `tiene que ser uno de: ${pide.join(', ')}`;
}

/** Cómo figura un punto en su renglón de `roadmap.md`: casilla, columna de estado o nada. */
export function estadoEnIndice(renglon: string): 'marcado' | 'sin-marcar' | string | null {
  if (/^\s*[-*+] \[[xX]\]/.test(renglon)) return 'marcado';
  if (/^\s*[-*+] \[ \]/.test(renglon)) return 'sin-marcar';
  if (renglon.trim().startsWith('|')) {
    const celdas = renglon.split('|').map((c) => c.replace(/[^\p{L} ]/gu, '').trim());
    return celdas.find((c) => ESTADOS_ROADMAP.includes(c)) ?? null;
  }
  return null;
}

function describirEstado(enIndice: string): string {
  if (enIndice === 'marcado') return 'con la casilla marcada';
  if (enIndice === 'sin-marcar') return 'con la casilla sin marcar';
  return `como \`${enIndice}\``;
}

// ---------------------------------------------------------------------------
// Desde la terminal

/** Lee los `.md` de una carpeta y sus subcarpetas, salteando las que empiezan con punto. */
export function leerCarpeta(carpeta: string, base = carpeta, notas: Notas = new Map()): Notas {
  for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
    if (entrada.name.startsWith('.')) continue;
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) leerCarpeta(ruta, base, notas);
    else if (entrada.name.endsWith('.md')) {
      const relativa = path.relative(base, ruta).split(path.sep).join('/');
      notas.set(relativa, readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n'));
    }
  }
  return notas;
}

function main() {
  const carpeta = path.resolve('docs');
  const notas = leerCarpeta(carpeta);
  const problemas = verificarDocs(notas, (ruta) => existsSync(path.join(carpeta, ruta)));
  for (const p of problemas)
    console.log(`docs/${p.archivo}:${p.linea}  ${p.mensaje}  [${p.regla}]`);
  if (problemas.length > 0) {
    console.log(`\n${problemas.length} problema(s) en la documentación.`);
    process.exitCode = 1;
  } else {
    console.log(`Documentación revisada: ${notas.size} notas, sin problemas.`);
  }
}

// Corre solo desde la terminal (`node scripts/verificar-docs.ts`), no cuando lo importan las pruebas.
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/verificar-docs.ts')) main();
