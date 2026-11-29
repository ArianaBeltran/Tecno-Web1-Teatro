/** Reglas de negocio y claves de almacenamiento centralizadas. */

export const ZONA_HORARIA = 'America/La_Paz';

export const MAX_BUTACAS_POR_RESERVA = 6;
export const BUTACAS_POR_FILA = 12;

export const ZONAS = {
  vip: { nombre: 'Platea VIP', precio: 80 },
  platea: { nombre: 'Platea', precio: 60 },
  balcon: { nombre: 'Balcón', precio: 40 },
};

/** Distribución de la sala: 8 filas × 12 butacas = 96 butacas por función. */
export const FILAS = [
  { letra: 'A', zona: 'vip' },
  { letra: 'B', zona: 'vip' },
  { letra: 'C', zona: 'platea' },
  { letra: 'D', zona: 'platea' },
  { letra: 'E', zona: 'platea' },
  { letra: 'F', zona: 'platea' },
  { letra: 'G', zona: 'balcon' },
  { letra: 'H', zona: 'balcon' },
];

export const TOTAL_BUTACAS = FILAS.length * BUTACAS_POR_FILA;

export const SALA = 'Auditorio UCB · La Paz';

/** Géneros sugeridos al cargar una obra en el panel de administración. */
export const GENEROS = ['drama', 'tragedia', 'comedia', 'musical', 'infantil', 'monólogo', 'danza'];

export const CLASIFICACIONES = ['Todo público', 'Mayores de 12', 'Mayores de 14', 'Mayores de 18'];

const PREFIJO = 'teatroUCB';
export const STORAGE_KEYS = {
  cacheObras: `${PREFIJO}.cacheObras.v3`,
  seleccion: `${PREFIJO}.seleccion.v3`,
};
