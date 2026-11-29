import { useCallback, useEffect, useMemo } from 'react';
import { STORAGE_KEYS } from '../config/constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { obtenerCarteleraRespaldo, obtenerObras } from '../services/obrasService.js';
import { ObrasContext } from './contexts.js';

const cargarObras = (signal) => obtenerObras({ signal });

/**
 * Carga la cartelera una sola vez para toda la app y decide qué mostrar:
 *  - api:      datos frescos de la API REST.
 *  - cache:    la API falló (o está cargando) y hay una copia guardada en localStorage.
 *  - respaldo: la API falló y no hay copia: se usa la cartelera incluida en la app.
 *  - local:    la API no está configurada (.env vacío): modo demostración.
 */
export function ObrasProvider({ children }) {
  const { status, data, error, recargar } = useFetch(cargarObras);
  const [cache, setCache] = useLocalStorage(STORAGE_KEYS.cacheObras, null);
  const respaldo = useMemo(() => obtenerCarteleraRespaldo(), []);

  useEffect(() => {
    if (status === 'success' && data.fuente === 'api') {
      setCache({ obras: data.obras, guardadoEn: new Date().toISOString() });
    }
  }, [status, data, setCache]);

  const valor = useMemo(() => {
    let obras = [];
    let fuente = null;
    let actualizadoEn = null;

    if (status === 'success') {
      ({ obras, fuente, obtenidoEn: actualizadoEn } = data);
    } else if (Array.isArray(cache?.obras) && cache.obras.length > 0) {
      obras = cache.obras;
      fuente = 'cache';
      actualizadoEn = cache.guardadoEn;
    } else if (status === 'error') {
      obras = respaldo;
      fuente = 'respaldo';
    }

    return { obras, status, error, fuente, actualizadoEn };
  }, [status, data, error, cache, respaldo]);

  const buscarPorSlug = useCallback((slug) => valor.obras.find((obra) => obra.slug === slug) ?? null, [valor.obras]);

  const contexto = useMemo(() => ({ ...valor, recargar, buscarPorSlug }), [valor, recargar, buscarPorSlug]);

  return <ObrasContext.Provider value={contexto}>{children}</ObrasContext.Provider>;
}
