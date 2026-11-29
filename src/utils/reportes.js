import { TOTAL_BUTACAS, ZONAS } from '../config/constants.js';
import { infoButaca } from './butacas.js';
import { diaLaPaz } from './fechas.js';

/**
 * Cálculos de los reportes de gestión (funciones puras: reciben tickets y
 * devuelven datos listos para tablas, gráficos y PDF).
 */

const sumar = (lista, fn) => lista.reduce((acc, x) => acc + fn(x), 0);

export const redondear = (n) => Math.round(n * 100) / 100;

/** Filtra tickets por rango de fechas de compra, obra, estado y texto libre. */
export function filtrarTickets(tickets, { desde, hasta, obraId, estado, texto, funcionId } = {}) {
  const q = texto?.trim().toLowerCase();
  return tickets.filter(
    (t) =>
      (!desde || diaLaPaz(t.creadaEn) >= desde) &&
      (!hasta || diaLaPaz(t.creadaEn) <= hasta) &&
      (!obraId || t.obraId === obraId) &&
      (!funcionId || t.funcionId === funcionId) &&
      (!estado || estado === 'todas' || t.estado === estado) &&
      (!q || `${t.codigo} ${t.nombre} ${t.email} ${t.obraNombre}`.toLowerCase().includes(q)),
  );
}

/** Indicadores principales del periodo. */
export function resumenGeneral(tickets) {
  const confirmadas = tickets.filter((t) => t.estado === 'confirmada');
  const canceladas = tickets.filter((t) => t.estado === 'cancelada');
  const ingresos = sumar(confirmadas, (t) => t.total);
  const entradas = sumar(confirmadas, (t) => t.asientos.length);
  const funciones = new Set(confirmadas.map((t) => t.funcionId)).size;
  return {
    reservas: confirmadas.length,
    canceladas: canceladas.length,
    ingresos,
    entradas,
    ticketPromedio: entradas ? ingresos / entradas : 0,
    tasaCancelacion: tickets.length ? canceladas.length / tickets.length : 0,
    ocupacionPromedio: funciones ? entradas / (funciones * TOTAL_BUTACAS) : 0,
    compradores: new Set(confirmadas.map((t) => t.usuarioId)).size,
  };
}

/** Ingresos, entradas y reservas por obra (ordenado por ingresos). */
export function ventasPorObra(tickets) {
  const mapa = new Map();
  tickets.forEach((t) => {
    const fila = mapa.get(t.obraId) ?? { obraId: t.obraId, obra: t.obraNombre, reservas: 0, entradas: 0, ingresos: 0, canceladas: 0 };
    if (t.estado === 'confirmada') {
      fila.reservas += 1;
      fila.entradas += t.asientos.length;
      fila.ingresos += t.total;
    } else {
      fila.canceladas += 1;
    }
    mapa.set(t.obraId, fila);
  });
  return [...mapa.values()].sort((a, b) => b.ingresos - a.ingresos);
}

/** Ocupación de cada función (entradas vendidas sobre 96 butacas). */
export function ocupacionPorFuncion(tickets) {
  const mapa = new Map();
  tickets
    .filter((t) => t.estado === 'confirmada')
    .forEach((t) => {
      const fila = mapa.get(t.funcionId) ?? { funcionId: t.funcionId, obra: t.obraNombre, fecha: t.fechaFuncion, entradas: 0, ingresos: 0 };
      fila.entradas += t.asientos.length;
      fila.ingresos += t.total;
      mapa.set(t.funcionId, fila);
    });
  return [...mapa.values()]
    .map((f) => ({ ...f, ocupacion: f.entradas / TOTAL_BUTACAS, libres: TOTAL_BUTACAS - f.entradas }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/**
 * Ocupación e ingresos de cada función programada, incluidas las que no tienen ventas.
 * `obras` viene de listarObrasAdmin() (cada obra trae sus funciones).
 */
export function reporteFunciones(obras, tickets) {
  const confirmadas = tickets.filter((t) => t.estado === 'confirmada');
  return obras
    .flatMap((obra) =>
      obra.funciones.map((f) => {
        const ventas = confirmadas.filter((t) => t.funcionId === f.id);
        const entradas = sumar(ventas, (t) => t.asientos.length);
        return {
          funcionId: f.id,
          obra: obra.nombre,
          fecha: f.fecha,
          sala: f.sala,
          entradas,
          libres: TOTAL_BUTACAS - entradas,
          ocupacion: entradas / TOTAL_BUTACAS,
          ingresos: sumar(ventas, (t) => t.total),
        };
      }),
    )
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Ventas por día de compra (para el gráfico de barras). Rellena los días sin ventas. */
export function ventasPorDia(tickets, desde, hasta) {
  const confirmadas = tickets.filter((t) => t.estado === 'confirmada');
  const mapa = new Map();
  confirmadas.forEach((t) => {
    const dia = diaLaPaz(t.creadaEn);
    const fila = mapa.get(dia) ?? { dia, reservas: 0, entradas: 0, ingresos: 0 };
    fila.reservas += 1;
    fila.entradas += t.asientos.length;
    fila.ingresos += t.total;
    mapa.set(dia, fila);
  });
  const dias = [...mapa.keys()].sort();
  const inicio = desde || dias[0];
  const fin = hasta || dias[dias.length - 1];
  if (!inicio || !fin) return [];
  const resultado = [];
  for (let d = new Date(`${inicio}T12:00:00Z`); d <= new Date(`${fin}T12:00:00Z`) && resultado.length < 120; d.setUTCDate(d.getUTCDate() + 1)) {
    const clave = d.toISOString().slice(0, 10);
    resultado.push(mapa.get(clave) ?? { dia: clave, reservas: 0, entradas: 0, ingresos: 0 });
  }
  return resultado;
}

/** Entradas e ingresos por zona de la sala. */
export function ventasPorZona(tickets) {
  const base = Object.fromEntries(Object.entries(ZONAS).map(([clave, z]) => [clave, { zona: z.nombre, precio: z.precio, entradas: 0, ingresos: 0 }]));
  tickets
    .filter((t) => t.estado === 'confirmada')
    .flatMap((t) => t.asientos)
    .forEach((id) => {
      const info = infoButaca(id);
      if (!info) return;
      base[info.zonaClave].entradas += 1;
      base[info.zonaClave].ingresos += info.precio;
    });
  return Object.values(base);
}

/** Clientes con más compras. */
export function mejoresClientes(tickets, limite = 10) {
  const mapa = new Map();
  tickets
    .filter((t) => t.estado === 'confirmada')
    .forEach((t) => {
      const clave = t.email || t.usuarioId;
      const fila = mapa.get(clave) ?? { email: t.email, nombre: t.nombre, reservas: 0, entradas: 0, ingresos: 0 };
      fila.reservas += 1;
      fila.entradas += t.asientos.length;
      fila.ingresos += t.total;
      mapa.set(clave, fila);
    });
  return [...mapa.values()].sort((a, b) => b.ingresos - a.ingresos).slice(0, limite);
}

export const porcentaje = (valor) => `${(valor * 100).toFixed(1)}%`;
