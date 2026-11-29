import { useDialogo } from '../../hooks/useDialogo.js';
import { rutaPublica } from '../../utils/texto.js';

/** Visor ampliado de la galería con <dialog>; navega con botones o flechas del teclado. */
export default function Lightbox({ obras, indice, alCerrar, alCambiar }) {
  const abierto = indice !== null;
  const propsDialogo = useDialogo(abierto, alCerrar);
  const obra = abierto ? obras[indice] : null;

  const mover = (paso) => alCambiar((indice + paso + obras.length) % obras.length);

  const alPresionarTecla = (evento) => {
    if (evento.key === 'ArrowLeft') mover(-1);
    if (evento.key === 'ArrowRight') mover(1);
  };

  return (
    <dialog {...propsDialogo} className="lightbox" aria-label="Visor de imágenes" onKeyDown={alPresionarTecla}>
      {obra && (
        <>
          <button type="button" className="lightbox__cerrar" onClick={alCerrar} aria-label="Cerrar visor">
            ✕
          </button>
          <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => mover(-1)} aria-label="Imagen anterior">
            ‹
          </button>
          <figure>
            <img src={rutaPublica(`/images/${obra.imagen}-lg.jpg`)} alt={obra.alt} />
            <figcaption>
              {obra.titulo} · {obra.autor} · {obra.anio}
            </figcaption>
          </figure>
          <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => mover(1)} aria-label="Imagen siguiente">
            ›
          </button>
        </>
      )}
    </dialog>
  );
}
