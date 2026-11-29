import { useCallback, useEffect, useMemo, useState } from 'react';
import { MAX_BUTACAS_POR_RESERVA, STORAGE_KEYS } from '../config/constants.js';
import { obtenerOcupadas } from '../services/reservasService.js';
import { infoButaca, ordenarButacas, totalButacas } from '../utils/butacas.js';
import { useLocalStorage } from './useLocalStorage.js';

const SIN_SELECCION = { funcionId: null, asientos: [] };
const REFRESCO_MS = 20000;

/**
 * Lógica del mapa de butacas (RF-02) para una función:
 * butacas ocupadas (desde Supabase, se refrescan cada 20 s), selección
 * persistida en localStorage, total y límite.
 */
export function useSeleccionButacas(funcionId) {
  const [guardada, setGuardada] = useLocalStorage(STORAGE_KEYS.seleccion, SIN_SELECCION);
  const [ocupadasLista, setOcupadasLista] = useState([]);
  const [cargandoMapa, setCargandoMapa] = useState(false);

  const refrescarOcupadas = useCallback(async () => {
    if (!funcionId) return;
    try {
      setOcupadasLista(await obtenerOcupadas(funcionId));
    } catch {
      /* se mantiene el último mapa conocido */
    }
  }, [funcionId]);

  useEffect(() => {
    let activo = true;
    setOcupadasLista([]);
    if (!funcionId) return undefined;
    setCargandoMapa(true);
    obtenerOcupadas(funcionId)
      .then((lista) => activo && setOcupadasLista(lista))
      .catch(() => {})
      .finally(() => activo && setCargandoMapa(false));
    const intervalo = setInterval(refrescarOcupadas, REFRESCO_MS);
    window.addEventListener('focus', refrescarOcupadas);
    return () => {
      activo = false;
      clearInterval(intervalo);
      window.removeEventListener('focus', refrescarOcupadas);
    };
  }, [funcionId, refrescarOcupadas]);

  const ocupadas = useMemo(() => new Set(ocupadasLista), [ocupadasLista]);

  const seleccion = useMemo(() => {
    if (!funcionId || guardada?.funcionId !== funcionId || !Array.isArray(guardada.asientos)) return [];
    return guardada.asientos.filter((id) => infoButaca(id) && !ocupadas.has(id)).sort(ordenarButacas);
  }, [funcionId, guardada, ocupadas]);

  const alternar = useCallback(
    (id) => {
      if (!funcionId || ocupadas.has(id)) return { ok: false, mensaje: 'Esa butaca ya está ocupada.' };
      const yaElegida = seleccion.includes(id);
      if (!yaElegida && seleccion.length >= MAX_BUTACAS_POR_RESERVA) {
        return { ok: false, mensaje: `Puedes elegir hasta ${MAX_BUTACAS_POR_RESERVA} butacas por reserva.` };
      }
      const asientos = yaElegida ? seleccion.filter((x) => x !== id) : [...seleccion, id];
      setGuardada({ funcionId, asientos });
      return { ok: true };
    },
    [funcionId, ocupadas, seleccion, setGuardada],
  );

  const limpiar = useCallback(() => setGuardada({ funcionId, asientos: [] }), [funcionId, setGuardada]);

  const detalle = useMemo(() => seleccion.map(infoButaca), [seleccion]);
  const total = useMemo(() => totalButacas(seleccion), [seleccion]);

  return {
    seleccion,
    ocupadas,
    detalle,
    total,
    alternar,
    limpiar,
    cargandoMapa,
    refrescarOcupadas,
    limiteAlcanzado: seleccion.length >= MAX_BUTACAS_POR_RESERVA,
  };
}
