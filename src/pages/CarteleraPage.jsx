import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import EstadoCartelera from '../components/obras/EstadoCartelera.jsx';
import FiltrosCartelera from '../components/obras/FiltrosCartelera.jsx';
import EventoCard from '../components/obras/EventoCard.jsx';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { EstadoVacio, TarjetasEsqueleto } from '../components/ui/Estados.jsx';
import { useObras } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { normalizar } from '../utils/texto.js';

/** RF-01: cartelera con filtro por género y búsqueda (estado guardado en la URL). */
export default function CarteleraPage() {
  useDocumentTitle('Cartelera');
  const { obras, status } = useObras();
  const [parametros, setParametros] = useSearchParams();
  const genero = parametros.get('genero') ?? 'todas';
  const busqueda = parametros.get('q') ?? '';

  const generos = useMemo(() => [...new Set(obras.map((obra) => obra.genero))].sort(), [obras]);

  const filtradas = useMemo(() => {
    const texto = normalizar(busqueda);
    return obras.filter(
      (obra) =>
        (genero === 'todas' || obra.genero === genero) &&
        (!texto || normalizar(`${obra.nombre} ${obra.autor} ${obra.genero}`).includes(texto)),
    );
  }, [obras, genero, busqueda]);

  const actualizarFiltros = (cambios) => {
    const siguientes = new URLSearchParams(parametros);
    Object.entries(cambios).forEach(([clave, valor]) => {
      if (valor && valor !== 'todas') siguientes.set(clave, valor);
      else siguientes.delete(clave);
    });
    setParametros(siguientes, { replace: true });
  };

  const cargandoPorPrimeraVez = status === 'loading' && obras.length === 0;

  return (
    <section className="section section--noche">
      <div className="container">
        <EncabezadoPagina
          titulo="Cartelera teatral"
          intro="Obras en escena esta temporada. Filtra por género, mira el avance y compra tus entradas en línea."
        />
        <EstadoCartelera />

        {cargandoPorPrimeraVez && <TarjetasEsqueleto />}

        {!cargandoPorPrimeraVez && obras.length === 0 && (
          <EstadoVacio titulo="No hay obras en cartelera" mensaje="Muy pronto anunciaremos la nueva temporada." />
        )}

        {obras.length > 0 && (
          <>
            <FiltrosCartelera
              generos={generos}
              genero={genero}
              busqueda={busqueda}
              total={filtradas.length}
              alCambiarGenero={(valor) => actualizarFiltros({ genero: valor })}
              alBuscar={(valor) => actualizarFiltros({ q: valor })}
            />
            {filtradas.length > 0 ? (
              <div className="eventos-grid">
                {filtradas.map((obra) => (
                  <EventoCard key={obra.id} obra={obra} />
                ))}
              </div>
            ) : (
              <EstadoVacio icono="🔍" titulo="Sin resultados" mensaje="Ninguna obra coincide con tu búsqueda.">
                <button type="button" className="btn btn--outline" onClick={() => setParametros({}, { replace: true })}>
                  Ver todas las obras
                </button>
              </EstadoVacio>
            )}
          </>
        )}
      </div>
    </section>
  );
}
