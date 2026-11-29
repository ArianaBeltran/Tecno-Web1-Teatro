import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PRECIO_DESDE } from '../../utils/butacas.js';
import { fechaLarga, proximaFuncion } from '../../utils/fechas.js';
import { capitalizar } from '../../utils/texto.js';

const INTERVALO_MS = 6000;
const reducirMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Banner rotativo de obras destacadas: avanza solo cada 6 s, se pausa al pasar
 * el mouse o al enfocar, y se maneja con flechas, puntos o deslizando en el celular.
 */
export default function Carrusel({ obras }) {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const inicioToque = useRef(null);
  const total = obras.length;

  const ir = useCallback((n) => setIndice((n + total) % total), [total]);

  useEffect(() => {
    if (pausado || total < 2 || reducirMovimiento()) return undefined;
    const id = setInterval(() => setIndice((i) => (i + 1) % total), INTERVALO_MS);
    return () => clearInterval(id);
  }, [pausado, total]);

  useEffect(() => {
    if (indice >= total) setIndice(0);
  }, [indice, total]);

  if (total === 0) return null;

  return (
    <section
      className="carrusel"
      aria-roledescription="carrusel"
      aria-label="Obras destacadas"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      onTouchStart={(e) => (inicioToque.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (inicioToque.current === null) return;
        const delta = e.changedTouches[0].clientX - inicioToque.current;
        if (Math.abs(delta) > 50) ir(indice + (delta < 0 ? 1 : -1));
        inicioToque.current = null;
      }}
    >
      <div className="carrusel__pista" style={{ transform: `translateX(-${indice * 100}%)` }}>
        {obras.map((obra, i) => {
          const proxima = proximaFuncion(obra.funciones);
          return (
            <article
              key={obra.id}
              className="carrusel__slide"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${total}: ${obra.nombre}`}
              aria-hidden={i !== indice}
            >
              <picture>
                {obra.banner?.endsWith('.jpg') && obra.banner.includes('/media/') && !obra.banner.includes('supabase') && (
                  <source srcSet={obra.banner.replace('.jpg', '.webp')} type="image/webp" />
                )}
                <img src={obra.banner ?? obra.poster} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
              </picture>
              <div className="carrusel__info container">
                <p className="carrusel__etiqueta">
                  {capitalizar(obra.genero)} · {obra.clasificacion}
                </p>
                <h2 className="carrusel__titulo">{obra.nombre}</h2>
                <p className="carrusel__autor">de {obra.autor}</p>
                <p className="carrusel__fecha">{proxima ? `🗓️ ${fechaLarga(proxima.fecha)}` : 'Próximamente'}</p>
                <div className="carrusel__acciones">
                  {proxima && (
                    <Link className="btn btn--comprar" to={`/reservas?obra=${obra.slug}&funcion=${encodeURIComponent(proxima.id)}`} tabIndex={i === indice ? 0 : -1}>
                      Comprar entradas · desde Bs {PRECIO_DESDE}
                    </Link>
                  )}
                  <Link className="btn btn--outline" to={`/cartelera/${obra.slug}`} tabIndex={i === indice ? 0 : -1}>
                    Ver avance
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {total > 1 && (
        <>
          <button type="button" className="carrusel__flecha carrusel__flecha--prev" onClick={() => ir(indice - 1)} aria-label="Obra anterior">
            ‹
          </button>
          <button type="button" className="carrusel__flecha carrusel__flecha--next" onClick={() => ir(indice + 1)} aria-label="Obra siguiente">
            ›
          </button>
          <div className="carrusel__puntos" role="group" aria-label="Elegir diapositiva">
            {obras.map((obra, i) => (
              <button
                key={obra.id}
                type="button"
                className={i === indice ? 'is-active' : undefined}
                aria-label={`Ver ${obra.nombre}`}
                aria-current={i === indice}
                onClick={() => ir(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
