import { ejecutar, requerirSupabase, supabase } from './supabase.js';
import { ordenarButacas } from '../utils/butacas.js';

/** Convierte una fila de la vista `reservas_detalle` en el "ticket" que usa la interfaz. */
export function aTicket(fila) {
  return {
    id: fila.id,
    codigo: fila.codigo,
    estado: fila.estado,
    nombre: fila.nombre,
    email: fila.email,
    asientos: [...(fila.asientos ?? [])].sort(ordenarButacas),
    cantidad: fila.cantidad ?? fila.asientos?.length ?? 0,
    total: Number(fila.total),
    creadaEn: fila.created_at,
    canceladaEn: fila.cancelada_en,
    usuarioId: fila.usuario_id,
    funcionId: fila.funcion_id,
    fechaFuncion: fila.fecha_hora,
    sala: fila.sala,
    obraId: fila.obra_id,
    obraNombre: fila.obra,
    obraSlug: fila.obra_slug,
    genero: fila.genero,
  };
}

/** Butacas ocupadas de una función (consulta pública). */
export async function obtenerOcupadas(funcionId) {
  if (!supabase || !funcionId || funcionId.includes('__')) return [];
  const filas = await ejecutar(supabase.rpc('asientos_ocupados', { p_funcion_id: funcionId }));
  return filas.map((fila) => (typeof fila === 'string' ? fila : fila.asientos_ocupados));
}

async function detallePorCodigo(codigo) {
  const filas = await ejecutar(requerirSupabase().from('reservas_detalle').select('*').eq('codigo', codigo).limit(1));
  return aTicket(filas[0]);
}

/** Crea la reserva en el servidor (valida butacas libres, máximo 6 y función futura). */
export async function crearReserva({ funcionId, asientos, nombre }) {
  const db = requerirSupabase();
  const reserva = await ejecutar(
    db.rpc('crear_reserva', { p_funcion_id: funcionId, p_asientos: asientos, p_nombre: nombre }),
  );
  return detallePorCodigo(reserva.codigo);
}

export async function cancelarReserva(codigo) {
  await ejecutar(requerirSupabase().rpc('cancelar_reserva', { p_codigo: codigo }));
  return detallePorCodigo(codigo);
}

/** Reservas del usuario conectado (RLS filtra las de otros). */
export async function misReservas(usuarioId) {
  const filas = await ejecutar(
    requerirSupabase().from('reservas_detalle').select('*').eq('usuario_id', usuarioId).order('fecha_hora', { ascending: true }),
  );
  return filas.map(aTicket);
}

/** Todas las reservas para reportes (solo admin), con filtros opcionales. */
export async function reservasAdmin({ desde, hasta } = {}) {
  let consulta = requerirSupabase().from('reservas_detalle').select('*').order('created_at', { ascending: false }).limit(5000);
  if (desde) consulta = consulta.gte('created_at', desde);
  if (hasta) consulta = consulta.lte('created_at', hasta);
  const filas = await ejecutar(consulta);
  return filas.map(aTicket);
}
