import { useCallback, useEffect, useMemo, useState } from 'react';
import { TALLERES } from '../data/talleres.js';
import { correoInscripcionTaller } from '../services/emailService.js';
import { cuposTalleres, inscribirTaller } from '../services/comunidadService.js';
import { useAuth } from './useContexto.js';

/** Talleres con cupos en tiempo real (Supabase) e inscripción con correo de confirmación (RF-04). */
export function useTalleres() {
  const { usuario } = useAuth();
  const [inscritosPorTaller, setInscritos] = useState({});

  const recargar = useCallback(() => cuposTalleres().then(setInscritos).catch(() => {}), []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const talleres = useMemo(
    () =>
      TALLERES.map((taller) => {
        const inscritos = inscritosPorTaller[taller.id] ?? 0;
        const libres = Math.max(taller.cupos - inscritos, 0);
        return { ...taller, inscritos, libres, agotado: libres === 0 };
      }),
    [inscritosPorTaller],
  );

  const inscribir = useCallback(
    async (tallerId, datos) => {
      const taller = talleres.find((t) => t.id === tallerId);
      if (!taller || taller.agotado) throw new Error('Este taller ya no tiene cupos disponibles.');
      const inscripcion = { ...datos, correo: datos.correo.trim().toLowerCase(), taller_id: tallerId, taller_nombre: taller.nombre };
      try {
        await inscribirTaller({ ...inscripcion, usuario_id: usuario?.id ?? null });
      } catch (error) {
        if (/ya está inscrito/.test(error.message)) throw Object.assign(error, { campo: 'correo' });
        throw error;
      }
      setInscritos((previos) => ({ ...previos, [tallerId]: (previos[tallerId] ?? 0) + 1 }));
      const correo = await correoInscripcionTaller(inscripcion, taller);
      return { ...inscripcion, correoEnviado: correo.enviado };
    },
    [talleres, usuario],
  );

  return { talleres, inscribir, recargar };
}
