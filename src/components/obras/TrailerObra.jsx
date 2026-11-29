import { useState } from 'react';

/** Avance en video de la obra (RF-01) con mensaje alternativo si no carga. */
export default function TrailerObra({ obra }) {
  const [fallo, setFallo] = useState(false);

  if (!obra.trailer || fallo) {
    return (
      <div className="trailer trailer--vacio" role="note">
        <span aria-hidden="true">🎬</span>
        <p>El avance de esta obra estará disponible pronto.</p>
      </div>
    );
  }

  return (
    <video
      className="trailer"
      src={obra.trailer}
      poster={obra.banner ?? obra.poster ?? undefined}
      controls
      playsInline
      preload="metadata"
      onError={() => setFallo(true)}
      aria-label={`Avance de ${obra.nombre}`}
    >
      Tu navegador no puede reproducir video HTML5.
    </video>
  );
}
