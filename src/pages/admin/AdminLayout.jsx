import { NavLink, Outlet } from 'react-router-dom';
import { CORREO_ADMIN, CORREO_CONFIGURADO } from '../../config/env.js';
import { useAuth } from '../../hooks/useContexto.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

const SECCIONES = [
  { ruta: '/admin', texto: 'Resumen', icono: '📊', fin: true },
  { ruta: '/admin/reservas', texto: 'Reservas', icono: '🎟️' },
  { ruta: '/admin/obras', texto: 'Obras y funciones', icono: '🎭' },
  { ruta: '/admin/usuarios', texto: 'Usuarios', icono: '👥' },
  { ruta: '/admin/talleres', texto: 'Talleres', icono: '✍️' },
  { ruta: '/admin/configuracion', texto: 'Correo y sistema', icono: '⚙️' },
];

/** Panel de administración: navegación lateral + sección activa. */
export default function AdminLayout() {
  useDocumentTitle('Panel de administración');
  const { usuario } = useAuth();

  return (
    <section className="admin">
      <aside className="admin__lateral" aria-label="Secciones del panel">
        <p className="admin__marca">Panel de gestión</p>
        <p className="admin__usuario">
          {usuario.nombre}
          <small>{usuario.email}</small>
        </p>
        <nav>
          <ul>
            {SECCIONES.map((s) => (
              <li key={s.ruta}>
                <NavLink to={s.ruta} end={s.fin} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
                  <span aria-hidden="true">{s.icono}</span> {s.texto}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        {!CORREO_CONFIGURADO && (
          <p className="admin__alerta">⚠ Correos desactivados. Configura EmailJS en el archivo .env.</p>
        )}
        {CORREO_CONFIGURADO && !CORREO_ADMIN && <p className="admin__alerta">⚠ Falta VITE_ADMIN_EMAIL para recibir copias.</p>}
      </aside>
      <div className="admin__contenido">
        <Outlet />
      </div>
    </section>
  );
}
