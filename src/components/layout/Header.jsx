import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useObras, useToast } from '../../hooks/useContexto.js';
import { useScrollDirection } from '../../hooks/useScrollDirection.js';
import { capitalizar, primerNombre } from '../../utils/texto.js';

const ENLACES = [
  { ruta: '/cartelera', texto: 'Cartelera' },
  { ruta: '/talleres', texto: 'Talleres' },
  { ruta: '/galeria', texto: 'Galería' },
];

const claseEnlace = ({ isActive }) => (isActive ? 'is-active' : undefined);

/** Barra superior estilo boletería: logo, buscador, menú, cuenta y categorías. */
export default function Header() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { bajando } = useScrollDirection();
  const { usuario, esAdmin, salir } = useAuth();
  const { obras } = useObras();
  const toast = useToast();
  const generos = [...new Set(obras.map((o) => o.genero))].sort();
  const generoActivo = pathname === '/cartelera' ? new URLSearchParams(search).get('genero') : null;

  useEffect(() => {
    setMenuAbierto(false);
  }, [pathname, search]);

  const buscar = (evento) => {
    evento.preventDefault();
    const q = new FormData(evento.currentTarget).get('q').trim();
    navigate(q ? `/cartelera?q=${encodeURIComponent(q)}` : '/cartelera');
  };

  const cerrarSesion = async () => {
    await salir();
    toast.info('Cerraste sesión. ¡Vuelve pronto!');
    navigate('/');
  };

  const oculto = bajando && !menuAbierto;

  return (
    <header className={`site-header${oculto ? ' is-hidden' : ''}`}>
      <div className="container cabecera-barra">
        <Link to="/" className="marca" aria-label="Teatro UCB, ir al inicio">
          <span className="marca__icono" aria-hidden="true">✦</span>
          <span className="marca__texto">
            Teatro UCB<small>Boletería en línea</small>
          </span>
        </Link>

        <form className="buscador" role="search" onSubmit={buscar}>
          <label htmlFor="buscador-q" className="sr-only">
            Buscar obras
          </label>
          <input id="buscador-q" name="q" type="search" placeholder="Busca una obra, autor o género…" autoComplete="off" />
          <button type="submit" aria-label="Buscar">
            🔍
          </button>
        </form>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuAbierto}
          aria-controls="nav-principal"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuAbierto((abierto) => !abierto)}
        >
          {menuAbierto ? '✕' : '☰'}
        </button>

        <nav id="nav-principal" className={`menu${menuAbierto ? ' is-open' : ''}`} aria-label="Navegación principal">
          <ul className="menu__enlaces">
            {ENLACES.map(({ ruta, texto }) => (
              <li key={ruta}>
                <NavLink to={ruta} className={claseEnlace}>
                  {texto}
                </NavLink>
              </li>
            ))}
            {usuario && (
              <li>
                <NavLink to="/mis-reservas" className={claseEnlace}>
                  Mis entradas
                </NavLink>
              </li>
            )}
          </ul>
          <div className="menu__cuenta">
            {esAdmin && (
              <NavLink to="/admin" className="btn btn--chico btn--admin">
                ⚙ Panel
              </NavLink>
            )}
            {usuario ? (
              <>
                <span className="menu__saludo" title={usuario.email}>
                  <span className="avatar" aria-hidden="true">
                    {primerNombre(usuario.nombre).charAt(0).toUpperCase()}
                  </span>
                  {primerNombre(usuario.nombre)}
                </span>
                <button type="button" className="btn btn--outline btn--chico" onClick={cerrarSesion}>
                  Salir
                </button>
              </>
            ) : (
              <NavLink to="/ingresar" className="btn btn--chico">
                Ingresar
              </NavLink>
            )}
          </div>
        </nav>
      </div>

      {generos.length > 0 && !pathname.startsWith('/admin') && (
        <nav className="categorias" aria-label="Categorías">
          <div className="container categorias__lista">
            <Link to="/cartelera" className={pathname === '/cartelera' && !generoActivo ? 'is-active' : undefined}>
              Todas
            </Link>
            {generos.map((g) => (
              <Link key={g} to={`/cartelera?genero=${g}`} className={generoActivo === g ? 'is-active' : undefined}>
                {capitalizar(g)}
              </Link>
            ))}
            <Link to="/talleres" className={pathname === '/talleres' ? 'is-active' : undefined}>
              Talleres
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
