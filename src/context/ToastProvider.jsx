import { useCallback, useMemo, useRef, useState } from 'react';
import { ToastContext } from './contexts.js';

const DURACION_MS = 4500;

/** Avisos breves de éxito/error (feedback de cada acción del usuario). */
export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const siguienteId = useRef(0);

  const cerrar = useCallback((id) => setAvisos((lista) => lista.filter((aviso) => aviso.id !== id)), []);

  const mostrar = useCallback(
    (mensaje, tipo) => {
      siguienteId.current += 1;
      const id = siguienteId.current;
      setAvisos((lista) => [...lista.slice(-2), { id, mensaje, tipo }]);
      window.setTimeout(() => cerrar(id), DURACION_MS);
    },
    [cerrar],
  );

  const api = useMemo(
    () => ({
      exito: (mensaje) => mostrar(mensaje, 'exito'),
      error: (mensaje) => mostrar(mensaje, 'error'),
      info: (mensaje) => mostrar(mensaje, 'info'),
    }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {avisos.map((aviso) => (
          <div key={aviso.id} className={`toast toast--${aviso.tipo}`}>
            <span className="toast__icono" aria-hidden="true">
              {aviso.tipo === 'error' ? '✕' : aviso.tipo === 'info' ? 'ℹ' : '✓'}
            </span>
            <p>{aviso.mensaje}</p>
            <button type="button" className="toast__cerrar" onClick={() => cerrar(aviso.id)} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
