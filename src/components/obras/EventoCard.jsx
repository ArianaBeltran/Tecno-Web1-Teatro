import { Link } from 'react-router-dom';
import { ZONA_HORARIA } from '../../config/constants.js';
import { PRECIO_DESDE } from '../../utils/butacas.js';
import { fechaCorta, proximaFuncion } from '../../utils/fechas.js';
import { capitalizar } from '../../utils/texto.js';

/** Texto cuando la obra no tiene una función futura: distingue "aún sin fechas" de "ya terminó". */
const estadoSinFunciones = (obra) => (obra.funciones.length ? 'Temporada finalizada' : 'Funciones próximamente');

const dia = new Intl.DateTimeFormat('es-BO', { timeZone: ZONA_HORARIA, day: '2-digit' });
const mes = new Intl.DateTimeFormat('es-BO', { timeZone: ZONA_HORARIA, month: 'short' });

/** Tarjeta de evento estilo boletería: póster, fecha, lugar, precio y botón Comprar. */
export default function EventoCard({ obra }) {
  const proxima = proximaFuncion(obra.funciones);
  const enlace = `/cartelera/${obra.slug}`;

  return (
    <article className={`evento${proxima ? '' : ' is-finalizado'}`}>
      <Link to={enlace} className="evento__imagen" aria-label={`Ver ${obra.nombre}`}>
        {obra.poster ? (
          <img src={obra.poster} alt={`Póster de ${obra.nombre}`} loading="lazy" width="400" height="600" />
        ) : (
          <span className="evento__sin-imagen" aria-hidden="true">🎭</span>
        )}
        {proxima && (
          <time className="evento__fecha" dateTime={proxima.fecha}>
            <strong>{dia.format(new Date(proxima.fecha))}</strong>
            {mes.format(new Date(proxima.fecha)).replace('.', '')}
          </time>
        )}
        <span className="evento__genero">{capitalizar(obra.genero)}</span>
        {obra.trailer && (
          <span className="evento__video" title="Incluye avance en video">
            ▶ Avance
          </span>
        )}
      </Link>
      <div className="evento__cuerpo">
        <h3 className="evento__titulo">
          <Link to={enlace}>{obra.nombre}</Link>
        </h3>
        <p className="evento__autor">{obra.autor}</p>
        <p className="evento__lugar">📍 {proxima?.sala ?? 'Auditorio UCB · La Paz'}</p>
        <p className="evento__cuando">{proxima ? `🗓️ ${fechaCorta(proxima.fecha)}` : estadoSinFunciones(obra)}</p>
        <div className="evento__pie">
          <p className="evento__precio">
            <small>Desde</small> Bs {PRECIO_DESDE}
          </p>
          {proxima ? (
            <Link className="btn btn--chico btn--comprar" to={`/reservas?obra=${obra.slug}&funcion=${encodeURIComponent(proxima.id)}`}>
              Comprar
            </Link>
          ) : (
            <span className="btn btn--chico is-disabled" aria-disabled="true">
              {obra.funciones.length ? 'Finalizada' : 'Próximamente'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
