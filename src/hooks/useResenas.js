import { useCallback, useEffect, useMemo, useState } from 'react';
import { RESENAS_BASE } from '../data/galeria.js';
import { listarResenas, publicarResena } from '../services/comunidadService.js';
import { useAuth, useReservas } from './useContexto.js';

/**
 * Reseñas del público (RF-03) guardadas en Supabase. Solo puede opinar quien
 * tiene una reserva confirmada, y una sola vez por reserva (lo valida la BD).
 */
export function useResenas() {
  const { usuario } = useAuth();
  const { tickets } = useReservas();
  const [guardadas, setGuardadas] = useState([]);

  useEffect(() => {
    listarResenas().then(setGuardadas).catch(() => setGuardadas([]));
  }, []);

  const resenas = useMemo(() => [...guardadas, ...RESENAS_BASE], [guardadas]);

  const promedio = useMemo(
    () => (resenas.length ? resenas.reduce((suma, r) => suma + r.calificacion, 0) / resenas.length : 0),
    [resenas],
  );

  const reservasPorResenar = useMemo(() => {
    if (!usuario) return [];
    const usadas = new Set(guardadas.map((r) => r.reserva_id));
    return tickets.filter((t) => t.estado === 'confirmada' && !usadas.has(t.id));
  }, [guardadas, tickets, usuario]);

  const publicar = useCallback(
    async ({ codigo, calificacion, texto }) => {
      const reserva = reservasPorResenar.find((r) => r.codigo === codigo);
      if (!reserva) throw new Error('Esa reserva no existe o ya tiene una reseña.');
      const nueva = await publicarResena({ reserva, usuarioId: usuario.id, calificacion, texto });
      setGuardadas((previas) => [nueva, ...previas]);
      return nueva;
    },
    [reservasPorResenar, usuario],
  );

  const idsPropias = useMemo(
    () => new Set(guardadas.filter((r) => r.usuario_id === usuario?.id).map((r) => r.id)),
    [guardadas, usuario],
  );

  return { resenas, promedio, reservasPorResenar, publicar, idsPropias };
}
