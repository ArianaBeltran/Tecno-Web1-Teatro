import Modal from './Modal.jsx';

/** Confirmación con <dialog> (reemplaza al confirm() nativo del navegador). */
export default function ConfirmDialog({ abierto, titulo, mensaje, textoConfirmar = 'Confirmar', alConfirmar, alCancelar }) {
  return (
    <Modal abierto={abierto} alCerrar={alCancelar} titulo={titulo} className="modal--confirmar">
      <p className="modal__mensaje">{mensaje}</p>
      <div className="modal__acciones">
        <button type="button" className="btn btn--peligro" onClick={alConfirmar}>
          {textoConfirmar}
        </button>
        <button type="button" className="btn btn--outline" onClick={alCancelar} autoFocus>
          Volver
        </button>
      </div>
    </Modal>
  );
}
