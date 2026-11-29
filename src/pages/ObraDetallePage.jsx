import { Link, useParams } from 'react-router-dom';
import EventoCard from '../components/obras/EventoCard.jsx';
import TrailerObra from '../components/obras/TrailerObra.jsx';
import { Cargando, EstadoVacio } from '../components/ui/Estados.jsx';
import { ZONAS } from '../config/constants.js';
import { useObras } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { esPasada, fechaLarga, proximaFuncion } from '../utils/fechas.js';
import { capitalizar, rutaPublica } from '../utils/texto.js';

/** Ficha de la obra estilo boletería: banner, póster, compra por función, avance y precios. */
export default function ObraDetallePage() {
  const { slug } = useParams();
  const { obras, buscarPorSlug, status } = useObras();
  const obra = buscarPorSlug(slug);
  useDocumentTitle(obra?.nombre ?? 'Obra');

  if (!obra) {
    return (
      <section className="section section--noche">
        <div className="container">
          {status === 'loading' ? (
            <Cargando texto="Cargando la obra…" />
          ) : (
            <EstadoVacio icono="🎭" titulo="No encontramos esta obra" mensaje="Puede que ya no esté en cartelera.">
              <Link to="/cartelera" className="btn">
                Volver a la cartelera
              </Link>
            </EstadoVacio>
          )}
        </div>
      </section>
    );
  }

  const futuras = obra.funciones.filter((f) => !esPasada(f.fecha));
  const pasadas = obra.funciones.filter((f) => esPasada(f.fecha));
  const proxima = proximaFuncion(obra.funciones);
  const relacionadas = obras.filter((o) => o.id !== obra.id && proximaFuncion(o.funciones)).slice(0, 4);

  return (
    <article className="detalle">
      <header className="detalle__portada" style={{ '--fondo': `url("${obra.banner ?? obra.poster ?? ''}")` }}>
        <div className="container detalle__portada-grid">
          <img className="detalle__poster" src={obra.poster ?? rutaPublica('/media/sala.jpg')} alt={`Póster de ${obra.nombre}`} width="320" height="480" />
          <div className="detalle__cabecera">
            <nav className="migas" aria-label="Ruta de navegación">
              <Link to="/">Inicio</Link> <span aria-hidden="true">/</span> <Link to="/cartelera">Cartelera</Link>{' '}
              <span aria-hidden="true">/</span> <span aria-current="page">{obra.nombre}</span>
            </nav>
            <p className="detalle__chips">
              <span className="chip chip--solido">{capitalizar(obra.genero)}</span>
              <span className="chip">{obra.clasificacion}</span>
              {obra.duracionMin && <span className="chip">⏱ {obra.duracionMin} min</span>}
            </p>
            <h1 className="detalle__titulo">{obra.nombre}</h1>
            <p className="detalle__autor">de {obra.autor}</p>
            <ul className="detalle__datos">
              <li>📍 {proxima?.sala ?? 'Auditorio UCB · La Paz'}</li>
              <li>🗓️ {proxima ? `Próxima función: ${fechaLarga(proxima.fecha)}` : obra.funciones.length ? 'Temporada finalizada' : 'Funciones próximamente'}</li>
            </ul>
            {proxima && (
              <a className="btn btn--comprar" href="#funciones-titulo">
                Comprar entradas
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="section section--noche">
        <div className="container detalle__cuerpo">
          <div className="detalle__principal">
            <section aria-labelledby="sinopsis-titulo">
              <h2 id="sinopsis-titulo" className="seccion-titulo">
                Sinopsis
              </h2>
              <p className="detalle__sinopsis">{obra.sinopsis}</p>
            </section>
            <section aria-labelledby="avance-titulo">
              <h2 id="avance-titulo" className="seccion-titulo">
                Avance
              </h2>
              <TrailerObra obra={obra} />
            </section>
          </div>

          <aside className="compra" aria-labelledby="funciones-titulo">
            <h2 id="funciones-titulo" className="compra__titulo">
              🎟️ Elige tu función
            </h2>
            {futuras.length === 0 ? (
              <p className="compra__vacio">No hay funciones disponibles. Las nuevas fechas se anunciarán pronto.</p>
            ) : (
              <ul className="compra__funciones">
                {futuras.map((funcion) => (
                  <li key={funcion.id}>
                    <time dateTime={funcion.fecha}>
                      {fechaLarga(funcion.fecha)}
                      <small>{funcion.sala}</small>
                    </time>
                    <Link className="btn btn--chico btn--comprar" to={`/reservas?obra=${obra.slug}&funcion=${encodeURIComponent(funcion.id)}`}>
                      Comprar
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <h3 className="compra__subtitulo">Precios por zona</h3>
            <ul className="compra__precios">
              {Object.entries(ZONAS).map(([clave, zona]) => (
                <li key={clave}>
                  <span className="compra__zona" data-zona={clave} aria-hidden="true" />
                  {zona.nombre}
                  <strong>Bs {zona.precio}</strong>
                </li>
              ))}
            </ul>
            {pasadas.length > 0 && <p className="compra__nota">{pasadas.length === 1 ? "1 función ya realizada." : `${pasadas.length} funciones ya realizadas.`}</p>}
            <p className="compra__nota">Máximo 6 entradas por compra. Recibirás la confirmación en tu correo.</p>
          </aside>
        </div>
      </div>

      {relacionadas.length > 0 && (
        <section className="section section--agenda" aria-labelledby="relacionadas-titulo">
          <div className="container">
            <h2 id="relacionadas-titulo" className="seccion-titulo">
              También te puede gustar
            </h2>
            <div className="eventos-grid">
              {relacionadas.map((o) => (
                <EventoCard key={o.id} obra={o} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
