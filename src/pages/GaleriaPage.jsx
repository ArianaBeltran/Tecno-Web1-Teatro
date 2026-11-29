import { useState } from 'react';
import Estrellas from '../components/galeria/Estrellas.jsx';
import FormularioResena from '../components/galeria/FormularioResena.jsx';
import ImagenAdaptativa from '../components/galeria/ImagenAdaptativa.jsx';
import Lightbox from '../components/galeria/Lightbox.jsx';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { OBRAS_PASADAS } from '../data/galeria.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useResenas } from '../hooks/useResenas.js';

/** RF-03: archivo de obras pasadas (<picture> adaptativo + lightbox) y reseñas del público. */
export default function GaleriaPage() {
  useDocumentTitle('Galería y obras pasadas');
  const [indiceAbierto, setIndiceAbierto] = useState(null);
  const { resenas, promedio, reservasPorResenar, publicar, idsPropias } = useResenas();

  return (
    <>
      <section className="section section--noche">
        <div className="container">
          <EncabezadoPagina
            titulo="Galería y obras pasadas"
            intro="El archivo histórico de nuestras producciones. Pulsa una imagen para ampliarla."
          />
          <ul className="galeria-grid">
            {OBRAS_PASADAS.map((obra, indice) => (
              <li key={obra.id} className="pasada card">
                <button
                  type="button"
                  className="pasada__foto"
                  onClick={() => setIndiceAbierto(indice)}
                  aria-label={`Ampliar cartel de ${obra.titulo}`}
                >
                  <ImagenAdaptativa base={obra.imagen} alt={obra.alt} />
                </button>
                <h2 className="pasada__titulo">{obra.titulo}</h2>
                <p className="obra__autor">
                  {obra.autor} · {obra.anio}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--papel" aria-labelledby="resenas-titulo">
        <div className="container">
          <header className="resenas__cabecera">
            <h2 id="resenas-titulo" className="section__title">
              Reseñas del público
            </h2>
            <p className="resenas__promedio">
              <span className="resenas__numero">{promedio.toFixed(1)}</span>
              <Estrellas valor={promedio} />
              <small>({resenas.length} reseñas)</small>
            </p>
          </header>

          <ul className="resenas__lista">
            {resenas.map((resena) => (
              <li key={resena.id} className={`resena card${idsPropias.has(resena.id) ? ' resena--nueva' : ''}`}>
                <Estrellas valor={resena.calificacion} />
                <blockquote className="resena__texto">“{resena.texto}”</blockquote>
                <p className="resena__pie">
                  <strong>{resena.nombre}</strong> · {resena.obra}
                </p>
              </li>
            ))}
          </ul>

          <div className="resenas__nueva">
            <h3>Escribe tu reseña</h3>
            <FormularioResena reservasPorResenar={reservasPorResenar} alPublicar={publicar} />
          </div>
        </div>
      </section>

      <Lightbox obras={OBRAS_PASADAS} indice={indiceAbierto} alCerrar={() => setIndiceAbierto(null)} alCambiar={setIndiceAbierto} />
    </>
  );
}
