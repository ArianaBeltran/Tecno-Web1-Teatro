import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Carrusel from '../components/obras/Carrusel.jsx';
import EstadoCartelera from '../components/obras/EstadoCartelera.jsx';
import EventoCard from '../components/obras/EventoCard.jsx';
import { TarjetasEsqueleto } from '../components/ui/Estados.jsx';
import { useObras } from '../hooks/useContexto.js';
import { useContador } from '../hooks/useContador.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useTalleres } from '../hooks/useTalleres.js';
import { esPasada, fechaCorta, proximaFuncion } from '../utils/fechas.js';
import { capitalizar, formatearBs } from '../utils/texto.js';

function Dato({ meta, texto }) {
  const valor = useContador(meta);
  return (
    <li>
      <strong>{valor}</strong>
      <span>{texto}</span>
    </li>
  );
}

const PASOS = [
  { icono: '🎭', titulo: 'Elige la obra', texto: 'Mira el avance, la sinopsis y las fechas disponibles.' },
  { icono: '💺', titulo: 'Escoge tus butacas', texto: 'Selecciona hasta 6 asientos en el mapa interactivo de la sala.' },
  { icono: '📧', titulo: 'Recibe tu entrada', texto: 'Te llega la confirmación a tu Gmail y descargas el PDF con código QR.' },
];

export default function HomePage() {
  useDocumentTitle('');
  const { obras, status } = useObras();
  const { talleres } = useTalleres();
  const [genero, setGenero] = useState('todas');

  const conFunciones = useMemo(
    () =>
      obras
        .filter((o) => proximaFuncion(o.funciones))
        .sort((a, b) => proximaFuncion(a.funciones).fecha.localeCompare(proximaFuncion(b.funciones).fecha)),
    [obras],
  );
  const destacadas = useMemo(() => {
    const marcadas = conFunciones.filter((o) => o.destacada && o.banner);
    return marcadas.length > 0 ? marcadas : conFunciones.filter((o) => o.banner).slice(0, 4);
  }, [conFunciones]);
  const generos = useMemo(() => [...new Set(conFunciones.map((o) => o.genero))].sort(), [conFunciones]);
  const visibles = genero === 'todas' ? conFunciones : conFunciones.filter((o) => o.genero === genero);

  const agenda = useMemo(
    () =>
      obras
        .flatMap((obra) => obra.funciones.filter((f) => !esPasada(f.fecha)).map((funcion) => ({ obra, funcion })))
        .sort((a, b) => a.funcion.fecha.localeCompare(b.funcion.fecha))
        .slice(0, 6),
    [obras],
  );

  const cargandoPorPrimeraVez = status === 'loading' && obras.length === 0;

  return (
    <>
      <h1 className="sr-only">Teatro UCB · Boletería en línea</h1>
      {cargandoPorPrimeraVez ? <div className="carrusel carrusel--cargando" aria-hidden="true" /> : <Carrusel obras={destacadas} />}

      <section className="section section--noche" aria-labelledby="cartelera-titulo">
        <div className="container">
          <div className="seccion-cabecera">
            <h2 id="cartelera-titulo" className="seccion-titulo">
              En cartelera
            </h2>
            <div className="pestanas" role="group" aria-label="Filtrar por género">
              {['todas', ...generos].map((g) => (
                <button key={g} type="button" className={`pestana${genero === g ? ' is-active' : ''}`} aria-pressed={genero === g} onClick={() => setGenero(g)}>
                  {g === 'todas' ? 'Todas' : capitalizar(g)}
                </button>
              ))}
            </div>
          </div>
          <EstadoCartelera />
          {cargandoPorPrimeraVez ? (
            <TarjetasEsqueleto />
          ) : visibles.length === 0 ? (
            <p className="section__intro">Muy pronto anunciaremos nuevas funciones.</p>
          ) : (
            <div className="eventos-grid">
              {visibles.map((obra) => (
                <EventoCard key={obra.id} obra={obra} />
              ))}
            </div>
          )}
          <p className="ver-todo">
            <Link to="/cartelera">Ver toda la cartelera →</Link>
          </p>
        </div>
      </section>

      {agenda.length > 0 && (
        <section className="section section--agenda" aria-labelledby="agenda-titulo">
          <div className="container">
            <h2 id="agenda-titulo" className="seccion-titulo">
              Próximas funciones
            </h2>
            <ol className="agenda">
              {agenda.map(({ obra, funcion }) => (
                <li key={funcion.id}>
                  <time dateTime={funcion.fecha}>{fechaCorta(funcion.fecha)}</time>
                  <span className="agenda__obra">
                    <strong>{obra.nombre}</strong>
                    <small>{funcion.sala}</small>
                  </span>
                  <Link className="btn btn--chico btn--comprar" to={`/reservas?obra=${obra.slug}&funcion=${encodeURIComponent(funcion.id)}`}>
                    Comprar
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="section section--noche" aria-labelledby="pasos-titulo">
        <div className="container">
          <h2 id="pasos-titulo" className="seccion-titulo seccion-titulo--centro">
            Compra en 3 pasos
          </h2>
          <ol className="pasos">
            {PASOS.map((paso, i) => (
              <li key={paso.titulo} className="paso">
                <span className="paso__numero">{i + 1}</span>
                <span className="paso__icono" aria-hidden="true">
                  {paso.icono}
                </span>
                <h3>{paso.titulo}</h3>
                <p>{paso.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="promo-talleres" aria-labelledby="talleres-titulo">
        <div className="container promo-talleres__grid">
          <div>
            <p className="carrusel__etiqueta">Convocatoria 2027</p>
            <h2 id="talleres-titulo">Súbete al escenario</h2>
            <p>Talleres de actuación, dramaturgia y escenografía con la compañía. Cupos limitados.</p>
            <Link className="btn" to="/talleres">
              Ver talleres
            </Link>
          </div>
          <ul className="promo-talleres__lista">
            {talleres.map((t) => (
              <li key={t.id}>
                <span aria-hidden="true">{t.icono}</span>
                <span>
                  <strong>{t.nombre}</strong>
                  <small>
                    {t.horario} · {formatearBs(t.costo)} · {t.agotado ? 'Sin cupos' : `${t.libres} cupos`}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sala-banner" aria-label="La compañía en cifras">
        <ul className="stats container">
          <Dato meta={12} texto="Años en escena" />
          <Dato meta={48} texto="Obras estrenadas" />
          <Dato meta={96} texto="Butacas por función" />
        </ul>
      </section>
    </>
  );
}
