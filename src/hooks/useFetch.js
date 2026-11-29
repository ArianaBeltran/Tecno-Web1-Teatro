import { useCallback, useEffect, useState } from 'react';

/**
 * Ejecuta una petición asíncrona y expone su ciclo de vida:
 * status = 'loading' | 'success' | 'error'.
 *
 * - `peticion(signal)` debe ser una función estable (definida fuera del componente
 *   o memorizada con useCallback) que reciba un AbortSignal.
 * - Si el componente se desmonta o se vuelve a pedir, la petición anterior se cancela.
 * - `recargar()` repite la petición (botón "Reintentar").
 */
export function useFetch(peticion) {
  const [estado, setEstado] = useState({ status: 'loading', data: null, error: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setEstado((previo) => ({ ...previo, status: 'loading', error: null }));

    peticion(controlador.signal)
      .then((data) => {
        if (!controlador.signal.aborted) setEstado({ status: 'success', data, error: null });
      })
      .catch((error) => {
        if (!controlador.signal.aborted) setEstado((previo) => ({ status: 'error', data: previo.data, error }));
      });

    return () => controlador.abort();
  }, [peticion, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);

  return { ...estado, recargar };
}
