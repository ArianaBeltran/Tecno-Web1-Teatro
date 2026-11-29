import { useId } from 'react';
import { useDialogo } from '../../hooks/useDialogo.js';

/** Ventana modal accesible basada en <dialog> nativo (RF-04). */
export default function Modal({ abierto, alCerrar, titulo, children, className = '' }) {
  const idTitulo = useId();
  const propsDialogo = useDialogo(abierto, alCerrar);

  return (
    <dialog {...propsDialogo} className={`modal ${className}`.trim()} aria-labelledby={idTitulo}>
      <header className="modal__cabecera">
        <h2 id={idTitulo} className="modal__titulo">
          {titulo}
        </h2>
        <button type="button" className="modal__cerrar" onClick={alCerrar} aria-label="Cerrar ventana">
          ✕
        </button>
      </header>
      {abierto && children}
    </dialog>
  );
}
