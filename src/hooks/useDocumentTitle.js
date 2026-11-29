import { useEffect } from 'react';

/** Actualiza el título de la pestaña al cambiar de ruta (accesibilidad y SEO). */
export function useDocumentTitle(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | Teatro UCB` : 'Teatro UCB | Cartelera y reservas';
  }, [titulo]);
}
