import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useContexto.js';
import { Cargando, EstadoVacio } from '../ui/Estados.jsx';

/**
 * Ruta protegida: sin sesión redirige a /ingresar y luego vuelve a la página pedida.
 * Con `soloAdmin` además exige el rol de administrador.
 */
export default function RequireAuth({ children, soloAdmin = false, motivo = 'Inicia sesión para continuar.' }) {
  const { usuario, cargando, esAdmin } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <section className="section section--noche">
        <div className="container">
          <Cargando texto="Verificando tu sesión…" />
        </div>
      </section>
    );
  }

  if (!usuario) {
    return <Navigate to="/ingresar" replace state={{ desde: location, motivo }} />;
  }

  if (soloAdmin && !esAdmin) {
    return (
      <section className="section section--noche">
        <div className="container">
          <EstadoVacio icono="🔒" titulo="Acceso solo para administradores" mensaje="Tu cuenta no tiene permisos para ver esta sección." />
        </div>
      </section>
    );
  }

  return children;
}
