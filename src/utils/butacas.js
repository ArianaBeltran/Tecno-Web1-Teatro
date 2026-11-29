import { FILAS, ZONAS } from '../config/constants.js';

/** Datos de una butaca a partir de su id ("C7" → fila C, platea, Bs 60). */
export function infoButaca(id) {
  const fila = FILAS.find((f) => f.letra === id[0]);
  if (!fila) return null;
  const zona = ZONAS[fila.zona];
  return { id, fila: fila.letra, numero: Number(id.slice(1)), zonaClave: fila.zona, zona: zona.nombre, precio: zona.precio };
}

export const ordenarButacas = (a, b) => a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1));

export const totalButacas = (ids) => ids.reduce((suma, id) => suma + (infoButaca(id)?.precio ?? 0), 0);

/** Precio más bajo de la sala ("Desde Bs 40"). */
export const PRECIO_DESDE = Math.min(...Object.values(ZONAS).map((z) => z.precio));
