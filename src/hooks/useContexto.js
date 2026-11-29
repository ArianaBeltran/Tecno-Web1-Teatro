import { useContext } from 'react';
import { AuthContext, ObrasContext, ReservasContext, ToastContext } from '../context/contexts.js';

function useContextoObligatorio(Contexto, nombre) {
  const valor = useContext(Contexto);
  if (valor === null) {
    throw new Error(`${nombre} debe usarse dentro de su Provider (ver src/context/AppProviders.jsx).`);
  }
  return valor;
}

/** Sesión: { usuario, cargando, esAdmin, ingresar, registrar, salir, refrescarPerfil }. */
export const useAuth = () => useContextoObligatorio(AuthContext, 'useAuth');

/** Cartelera: { obras, status, error, fuente, recargar, buscarPorSlug… }. */
export const useObras = () => useContextoObligatorio(ObrasContext, 'useObras');

/** Reservas del usuario: { tickets, estado, recargar, crearReserva, cancelarReserva }. */
export const useReservas = () => useContextoObligatorio(ReservasContext, 'useReservas');

/** Avisos emergentes: toast.exito('…'), toast.error('…'), toast.info('…'). */
export const useToast = () => useContextoObligatorio(ToastContext, 'useToast');
