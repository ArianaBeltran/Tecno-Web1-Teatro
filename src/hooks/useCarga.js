import { useCallback, useEffect, useState } from 'react';

/**
 * Carga datos asíncronos para el panel de administración.
 * `peticion` debe ser estable (useCallback o función de módulo).
 */
export function useCarga(peticion) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: null });

  const recargar = useCallback(async () => {
    setEstado((previo) => ({ ...previo, cargando: true, error: null }));
    try {
      const datos = await peticion();
      setEstado({ cargando: false, datos, error: null });
    } catch (error) {
      setEstado((previo) => ({ cargando: false, datos: previo.datos, error }));
    }
  }, [peticion]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { ...estado, recargar, setDatos: (fn) => setEstado((p) => ({ ...p, datos: typeof fn === 'function' ? fn(p.datos) : fn })) };
}
