import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useScrollDirection } from '../../hooks/useScrollDirection.js';
import Footer from './Footer.jsx';
import Header from './Header.jsx';

/** Estructura común de todas las rutas: header, contenido (<Outlet />) y footer. */
export default function Layout() {
  const { pathname } = useLocation();
  const { lejos } = useScrollDirection();
  const principal = useRef(null);
  const primeraCarga = useRef(true);

  // Al navegar: vuelve arriba y mueve el foco al contenido (lectores de pantalla).
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (primeraCarga.current) {
      primeraCarga.current = false;
      return;
    }
    principal.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" ref={principal} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      {lejos && (
        <button
          type="button"
          className="btn-arriba"
          aria-label="Volver arriba"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      )}
    </>
  );
}
