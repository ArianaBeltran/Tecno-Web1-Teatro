import { useEffect, useRef } from 'react';

/**
 * Controla un <dialog> nativo de forma declarativa:
 * abre con showModal() (foco atrapado, tecla Esc y ::backdrop incluidos)
 * y cierra al hacer clic fuera del cuadro.
 *
 * @returns props para el <dialog>: { ref, onClose, onClick }
 */
export function useDialogo(abierto, alCerrar) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  const onClick = (evento) => {
    const dialogo = ref.current;
    if (evento.target !== dialogo) return;
    const r = dialogo.getBoundingClientRect();
    const fuera = evento.clientX < r.left || evento.clientX > r.right || evento.clientY < r.top || evento.clientY > r.bottom;
    if (fuera) alCerrar();
  };

  return { ref, onClose: alCerrar, onClick };
}
