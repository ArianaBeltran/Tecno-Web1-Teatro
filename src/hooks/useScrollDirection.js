import { useEffect, useState } from 'react';

/**
 * Indica si el usuario está bajando la página (para ocultar el header)
 * y si pasó cierta altura (para mostrar el botón "volver arriba").
 */
export function useScrollDirection({ umbral = 80, margen = 6 } = {}) {
  const [estado, setEstado] = useState({ bajando: false, lejos: false });

  useEffect(() => {
    let ultimo = window.scrollY;
    let pendiente = false;

    const alHacerScroll = () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        const actual = window.scrollY;
        const delta = actual - ultimo;
        setEstado((previo) => {
          const bajando = actual < umbral ? false : delta > margen ? true : delta < -margen ? false : previo.bajando;
          const lejos = actual > 600;
          return bajando === previo.bajando && lejos === previo.lejos ? previo : { bajando, lejos };
        });
        if (Math.abs(delta) > margen) ultimo = actual;
        pendiente = false;
      });
    };

    window.addEventListener('scroll', alHacerScroll, { passive: true });
    return () => window.removeEventListener('scroll', alHacerScroll);
  }, [umbral, margen]);

  return estado;
}
