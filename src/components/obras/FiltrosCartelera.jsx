import { capitalizar } from '../../utils/texto.js';

/** Filtro por género (chips) y búsqueda en tiempo real por título o autor. */
export default function FiltrosCartelera({ generos, genero, busqueda, total, alCambiarGenero, alBuscar }) {
  const opciones = ['todas', ...generos];

  return (
    <div className="filtros-cartelera">
      <div className="campo campo--buscar">
        <label htmlFor="buscar-obra">Buscar obra o autor</label>
        <input
          id="buscar-obra"
          type="search"
          value={busqueda}
          onChange={(evento) => alBuscar(evento.target.value)}
          placeholder="Ej.: Hamlet, Lorca…"
          autoComplete="off"
        />
      </div>

      <div className="filtros" role="group" aria-label="Filtrar obras por género">
        {opciones.map((opcion) => (
          <button
            key={opcion}
            type="button"
            className={`chip${genero === opcion ? ' is-active' : ''}`}
            aria-pressed={genero === opcion}
            onClick={() => alCambiarGenero(opcion)}
          >
            {opcion === 'todas' ? 'Todas' : capitalizar(opcion)}
          </button>
        ))}
      </div>

      <p className="filtros__total" aria-live="polite">
        {total === 1 ? '1 obra en cartelera' : `${total} obras en cartelera`}
      </p>
    </div>
  );
}
