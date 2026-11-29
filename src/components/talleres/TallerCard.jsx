import { fechaSimple } from '../../utils/fechas.js';
import { formatearBs } from '../../utils/texto.js';

/** Tarjeta de taller con barra de cupos (RF-04). */
export default function TallerCard({ taller, alInscribirse }) {
  const ocupacion = Math.round((taller.inscritos / taller.cupos) * 100);

  return (
    <article className={`taller card${taller.agotado ? ' is-agotado' : ''}`}>
      <span className="taller__icono" aria-hidden="true">
        {taller.icono}
      </span>
      <h2 className="taller__nombre">{taller.nombre}</h2>
      <p className="taller__descripcion">{taller.descripcion}</p>
      <ul className="taller__datos">
        <li>📅 {taller.horario}</li>
        <li>
          🗓️ Inicio: <time dateTime={taller.inicio}>{fechaSimple(`${taller.inicio}T12:00:00-04:00`)}</time>
        </li>
        <li>💰 {formatearBs(taller.costo)}</li>
      </ul>
      <p className="taller__cupos">
        {taller.agotado ? 'Cupos agotados' : `${taller.libres} de ${taller.cupos} cupos disponibles`}
      </p>
      <div
        className="barra"
        role="progressbar"
        aria-label={`Cupos ocupados de ${taller.nombre}`}
        aria-valuemin={0}
        aria-valuemax={taller.cupos}
        aria-valuenow={taller.inscritos}
      >
        <span style={{ width: `${ocupacion}%` }} />
      </div>
      <button type="button" className="btn" onClick={() => alInscribirse(taller)} disabled={taller.agotado}>
        {taller.agotado ? 'Sin cupos' : 'Inscribirme'}
      </button>
    </article>
  );
}
