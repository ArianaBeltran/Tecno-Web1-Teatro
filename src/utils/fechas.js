import { ZONA_HORARIA } from '../config/constants.js';

const formatoCorto = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA_HORARIA,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatoLargo = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA_HORARIA,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatoHora = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA_HORARIA,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatoFecha = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA_HORARIA,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const fechaCorta = (iso) => formatoCorto.format(new Date(iso));
export const fechaLarga = (iso) => {
  const texto = formatoLargo.format(new Date(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
export const hora = (iso) => formatoHora.format(new Date(iso));
export const fechaSimple = (iso) => formatoFecha.format(new Date(iso));

export const esPasada = (iso, ahora = new Date()) => new Date(iso) < ahora;

/** Primera función que todavía no ocurrió (las funciones vienen ordenadas). */
export function proximaFuncion(funciones = [], ahora = new Date()) {
  return funciones.find((funcion) => !esPasada(funcion.fecha, ahora)) ?? null;
}

/**
 * Genera funciones para los próximos fines de semana (viernes, sábado y domingo)
 * en hora de La Paz (UTC-4, sin horario de verano). Se usa para la cartelera
 * de respaldo, de modo que la demo siempre tenga funciones disponibles.
 */
export function funcionesDeFinDeSemana(semanasAdelante, ahora = new Date(), turno = 0) {
  const OFFSET_LA_PAZ_MS = 4 * 60 * 60 * 1000;
  const local = new Date(ahora.getTime() - OFFSET_LA_PAZ_MS);
  const diasHastaViernes = (5 - local.getUTCDay() + 7) % 7 || 7;
  const base = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + diasHastaViernes + semanasAdelante * 7);

  // Dos obras por fin de semana en horarios que no se cruzan (igual que schema.sql).
  const horarios = turno === 0
    ? [{ dia: 0, horas: 19, minutos: 30 }, { dia: 1, horas: 19, minutos: 30 }, { dia: 2, horas: 18, minutos: 0 }]
    : [{ dia: -1, horas: 20, minutos: 0 }, { dia: 1, horas: 16, minutos: 0 }, { dia: 2, horas: 20, minutos: 30 }];

  return horarios.map(({ dia, horas, minutos }) => {
    const fecha = new Date(base + dia * 86_400_000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${fecha.getUTCFullYear()}-${pad(fecha.getUTCMonth() + 1)}-${pad(fecha.getUTCDate())}T${pad(horas)}:${pad(minutos)}:00-04:00`;
  });
}

/** "2026-12-04T19:30" (hora de La Paz) para un <input type="datetime-local">. */
export function aInputLocal(iso) {
  const d = new Date(new Date(iso).getTime() - 4 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 16);
}

/** Convierte el valor de un <input type="datetime-local"> (hora de La Paz) a ISO. */
export const deInputLocal = (valor) => new Date(`${valor}:00-04:00`).toISOString();

/** Fecha y hora compacta para tablas y PDF: 04/12/2026 19:30 */
const formatoTabla = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA_HORARIA, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
});
export const fechaTabla = (iso) => (iso ? formatoTabla.format(new Date(iso)).replace(',', '') : '');

/** Día de La Paz (YYYY-MM-DD) para agrupar en reportes. */
export const diaLaPaz = (iso) => new Date(new Date(iso).getTime() - 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
