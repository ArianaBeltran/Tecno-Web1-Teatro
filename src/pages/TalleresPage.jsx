import { useState } from 'react';
import ModalInscripcion from '../components/talleres/ModalInscripcion.jsx';
import TallerCard from '../components/talleres/TallerCard.jsx';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useTalleres } from '../hooks/useTalleres.js';

/** RF-04: talleres y convocatorias con inscripción en ventana modal nativa. */
export default function TalleresPage() {
  useDocumentTitle('Talleres y convocatorias');
  const { talleres, inscribir } = useTalleres();
  const [tallerActivo, setTallerActivo] = useState(null);

  return (
    <section className="section section--papel">
      <div className="container">
        <EncabezadoPagina
          titulo="Talleres y convocatorias"
          intro="Aprende con la compañía. Los cupos son limitados: inscríbete desde aquí."
        />

        <div className="talleres-grid">
          {talleres.map((taller) => (
            <TallerCard key={taller.id} taller={taller} alInscribirse={setTallerActivo} />
          ))}
        </div>

        <aside className="convocatoria card">
          <h2>📣 Convocatoria abierta: elenco 2027</h2>
          <p>
            La compañía busca nuevos actores y técnicos para la temporada 2027. Las inscripciones a los talleres cuentan
            como preselección.
          </p>
        </aside>
      </div>

      <ModalInscripcion
        key={tallerActivo?.id ?? 'sin-taller'}
        taller={tallerActivo}
        alCerrar={() => setTallerActivo(null)}
        alInscribir={inscribir}
      />
    </section>
  );
}
