import { fechaCorta } from '../../utils/fechas.js';

/** Selección de obra y función disponible. */
export default function SelectorFuncion({ obras, obra, funcion, funcionesFuturas, alCambiarObra, alCambiarFuncion }) {
  return (
    <div className="reserva__selectores">
      <div className="campo">
        <label htmlFor="sel-obra">Obra</label>
        <select id="sel-obra" value={obra.slug} onChange={(evento) => alCambiarObra(evento.target.value)}>
          {obras.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="campo">
        <label htmlFor="sel-funcion">Función</label>
        <select
          id="sel-funcion"
          value={funcion?.id ?? ''}
          onChange={(evento) => alCambiarFuncion(evento.target.value)}
          disabled={funcionesFuturas.length === 0}
        >
          {funcionesFuturas.length === 0 ? (
            <option value="">Sin funciones disponibles</option>
          ) : (
            funcionesFuturas.map((item) => (
              <option key={item.id} value={item.id}>
                {fechaCorta(item.fecha)}
              </option>
            ))
          )}
        </select>
      </div>
    </div>
  );
}
