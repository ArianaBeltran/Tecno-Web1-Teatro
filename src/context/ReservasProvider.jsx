import { useCallback, useEffect, useMemo, useState } from 'react';
import { MAX_BUTACAS_POR_RESERVA } from '../config/constants.js';
import { useAuth } from '../hooks/useContexto.js';
import { correoReservaCancelada, correoReservaConfirmada } from '../services/emailService.js';
import * as servicio from '../services/reservasService.js';
import { esPasada } from '../utils/fechas.js';
import { ReservasContext } from './contexts.js';

/**
 * Reservas del usuario conectado, guardadas en Supabase.
 * Crear y cancelar se hacen con funciones seguras del servidor (RPC) y
 * envían el correo de confirmación al Gmail del usuario y al administrador.
 */
export function ReservasProvider({ children }) {
  const { usuario } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [estado, setEstado] = useState('inactivo');

  const recargar = useCallback(async () => {
    if (!usuario) {
      setTickets([]);
      setEstado('inactivo');
      return;
    }
    setEstado('cargando');
    try {
      setTickets(await servicio.misReservas(usuario.id));
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }, [usuario]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const crearReserva = useCallback(
    async ({ funcion, asientos, nombre }) => {
      if (!usuario) throw new Error('Inicia sesión para confirmar la reserva.');
      if (esPasada(funcion.fecha)) throw new Error('Esta función ya se realizó. Elige otra fecha.');
      if (asientos.length === 0) throw new Error('Selecciona al menos una butaca.');
      if (asientos.length > MAX_BUTACAS_POR_RESERVA) throw new Error(`Puedes reservar hasta ${MAX_BUTACAS_POR_RESERVA} butacas.`);

      const ticket = await servicio.crearReserva({ funcionId: funcion.id, asientos, nombre });
      setTickets((previos) => [ticket, ...previos.filter((t) => t.codigo !== ticket.codigo)]);
      const correo = await correoReservaConfirmada(ticket, usuario);
      return { ticket, correo };
    },
    [usuario],
  );

  const cancelarReserva = useCallback(async (codigo) => {
    const ticket = await servicio.cancelarReserva(codigo);
    setTickets((previos) => previos.map((t) => (t.codigo === codigo ? ticket : t)));
    correoReservaCancelada(ticket);
    return ticket;
  }, []);

  const valor = useMemo(
    () => ({ tickets, estado, recargar, crearReserva, cancelarReserva }),
    [tickets, estado, recargar, crearReserva, cancelarReserva],
  );

  return <ReservasContext.Provider value={valor}>{children}</ReservasContext.Provider>;
}
