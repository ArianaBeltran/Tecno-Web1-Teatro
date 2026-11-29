import { Fragment, memo } from 'react';
import { BUTACAS_POR_FILA, FILAS, ZONAS } from '../../config/constants.js';

/** Una butaca del mapa. memo evita re-renderizar las 96 butacas cuando solo cambia una. */
const Butaca = memo(function Butaca({ id, numero, zonaClave, estado, pasillo, alElegir }) {
  const zona = ZONAS[zonaClave];
  const etiqueta = `Fila ${id[0]}, butaca ${numero}, ${zona.nombre}, Bs ${zona.precio}, ${estado}`;
  return (
    <button
      type="button"
      className={`seat seat--${estado}${pasillo ? ' seat--pasillo' : ''}`}
      data-zona={zonaClave}
      data-id={id}
      disabled={estado === 'ocupada'}
      aria-pressed={estado === 'seleccionada'}
      aria-label={etiqueta}
      title={`${zona.nombre} · Fila ${id[0]}, butaca ${numero} · Bs ${zona.precio}`}
      onClick={() => alElegir(id)}
    >
      {estado === 'ocupada' ? '✕' : numero}
    </button>
  );
});

function Leyenda() {
  return (
    <ul className="leyenda" aria-label="Leyenda del mapa">
      {Object.entries(ZONAS).map(([clave, zona]) => (
        <li key={clave}>
          <span className="seat seat--muestra seat--disponible" data-zona={clave} aria-hidden="true" />
          {zona.nombre} · Bs {zona.precio}
        </li>
      ))}
      <li>
        <span className="seat seat--muestra seat--seleccionada" aria-hidden="true" /> Seleccionada
      </li>
      <li>
        <span className="seat seat--muestra seat--ocupada" aria-hidden="true">
          ✕
        </span>{' '}
        Ocupada
      </li>
    </ul>
  );
}

/** Mapa gráfico e interactivo de la sala (RF-02): disponibles, ocupadas y seleccionadas. */
export default function MapaButacas({ ocupadas, seleccion, alElegir, cargando = false }) {
  const elegidas = new Set(seleccion);

  return (
    <div className={`reserva__mapa${cargando ? ' is-cargando' : ''}`} aria-busy={cargando}>
      <div className="escenario" aria-hidden="true">
        Escenario
      </div>
      <div className="mapa" role="group" aria-label="Mapa de butacas de la sala">
        {FILAS.map((fila, indice) => {
          const zona = ZONAS[fila.zona];
          const inicioDeZona = indice === 0 || FILAS[indice - 1].zona !== fila.zona;
          return (
            <Fragment key={fila.letra}>
              {inicioDeZona && (
                <p className="zona-titulo" data-zona={fila.zona}>
                  {zona.nombre} · Bs {zona.precio}
                </p>
              )}
              <div className="fila" role="group" aria-label={`Fila ${fila.letra}, ${zona.nombre}`}>
                <span className="fila__letra" aria-hidden="true">
                  {fila.letra}
                </span>
                {Array.from({ length: BUTACAS_POR_FILA }, (_, i) => {
                  const numero = i + 1;
                  const id = `${fila.letra}${numero}`;
                  const estado = ocupadas.has(id) ? 'ocupada' : elegidas.has(id) ? 'seleccionada' : 'disponible';
                  return (
                    <Butaca
                      key={id}
                      id={id}
                      numero={numero}
                      zonaClave={fila.zona}
                      estado={estado}
                      pasillo={numero === BUTACAS_POR_FILA / 2 + 1}
                      alElegir={alElegir}
                    />
                  );
                })}
              </div>
            </Fragment>
          );
        })}
      </div>
      <Leyenda />
    </div>
  );
}
