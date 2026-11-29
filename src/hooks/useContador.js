import { useEffect, useState } from 'react';

const prefiereMenosMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Anima un número desde 0 hasta `meta` (respeta prefers-reduced-motion). */
export function useContador(meta, duracionMs = 1600) {
  const [valor, setValor] = useState(() => (prefiereMenosMovimiento() ? meta : 0));

  useEffect(() => {
    if (prefiereMenosMovimiento()) {
      setValor(meta);
      return undefined;
    }
    let cuadro;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min((ahora - inicio) / duracionMs, 1);
      setValor(Math.round(meta * (1 - (1 - t) ** 3)));
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [meta, duracionMs]);

  return valor;
}
