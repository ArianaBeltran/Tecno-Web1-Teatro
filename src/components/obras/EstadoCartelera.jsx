import { useObras } from '../../hooks/useContexto.js';
import { fechaCorta, hora } from '../../utils/fechas.js';
import { Aviso } from '../ui/Estados.jsx';

/**
 * Feedback del consumo de la API: en vivo (éxito), actualizando (carga),
 * copia guardada o respaldo (error con botón Reintentar).
 */
export default function EstadoCartelera() {
  const { status, fuente, error, actualizadoEn, recargar } = useObras();
  const cargando = status === 'loading';

  const botonReintentar = (
    <button type="button" className="btn btn--chico" onClick={recargar} disabled={cargando}>
      {cargando ? 'Reintentando…' : 'Reintentar'}
    </button>
  );

  if (fuente === 'cache' && cargando) {
    return (
      <Aviso tipo="info">
        <span className="spinner spinner--chico" aria-hidden="true" /> Actualizando la cartelera…
      </Aviso>
    );
  }
  if (fuente === 'cache') {
    return (
      <Aviso tipo="advertencia" accion={botonReintentar}>
        <strong>Sin conexión con la API.</strong> {error?.message} Mostramos la cartelera guardada el{' '}
        {fechaCorta(actualizadoEn)}.
      </Aviso>
    );
  }
  if (fuente === 'respaldo') {
    return (
      <Aviso tipo="advertencia" accion={botonReintentar}>
        <strong>No se pudo cargar la cartelera en vivo.</strong> {error?.message} Mostramos la cartelera de respaldo.
      </Aviso>
    );
  }
  if (fuente === 'local') {
    return <Aviso tipo="info">Modo demostración: la API no está configurada, se muestra la cartelera local.</Aviso>;
  }
  if (fuente === 'api') {
    return (
      <p className="estado-api">
        <span className="estado-api__punto" aria-hidden="true" /> Cartelera en vivo · actualizada a las {hora(actualizadoEn)}
      </p>
    );
  }
  return null;
}
