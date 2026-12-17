export const categoriasViales = {
  control: { nombre: 'Control policial o de tránsito', icono: '🚔' },
  calle: { nombre: 'Calle en mal estado', icono: '🚧' },
  robo: { nombre: 'Robo', icono: '🚨' },
  accidente: { nombre: 'Accidente', icono: '💥' },
  cierre: { nombre: 'Calle cerrada', icono: '⛔' },
};

export type TipoAlerta = keyof typeof categoriasViales;
export type AlertaVial = {
  id: string;
  tipo: TipoAlerta;
  autor: string;
  creada: string;
  vence: string;
  latitud: number;
  longitud: number;
};

export type MarcaVial = Pick<AlertaVial, 'id' | 'tipo' | 'latitud' | 'longitud'>;
