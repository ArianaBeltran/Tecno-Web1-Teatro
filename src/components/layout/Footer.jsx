import { Link } from 'react-router-dom';

/** Pie de página en columnas (información, navegación, ayuda y contacto). */
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer__grid">
        <div>
          <p className="footer__logo">✦ Teatro UCB</p>
          <p className="footer__texto">
            Boletería oficial de la Compañía de Teatro de la Universidad Católica Boliviana “San Pablo”. Compra segura, entradas digitales y
            confirmación a tu correo.
          </p>
        </div>
        <nav aria-label="Explorar">
          <p className="footer__titulo">Explorar</p>
          <ul>
            <li><Link to="/cartelera">Cartelera</Link></li>
            <li><Link to="/reservas">Comprar entradas</Link></li>
            <li><Link to="/talleres">Talleres y convocatorias</Link></li>
            <li><Link to="/galeria">Galería y reseñas</Link></li>
          </ul>
        </nav>
        <nav aria-label="Mi cuenta">
          <p className="footer__titulo">Mi cuenta</p>
          <ul>
            <li><Link to="/ingresar">Ingresar / registrarme</Link></li>
            <li><Link to="/mis-reservas">Mis entradas</Link></li>
            <li><Link to="/ingresar" state={{ modo: 'recuperar' }}>Recuperar contraseña</Link></li>
          </ul>
        </nav>
        <div>
          <p className="footer__titulo">Contacto</p>
          <ul className="footer__contacto">
            <li>📍 Av. 14 de Septiembre Nº 4807, Obrajes · La Paz</li>
            <li>🕖 Boletería: mar. a dom. 15:00 – 20:00</li>
            <li>✉ teatro@ucb.edu.bo</li>
          </ul>
        </div>
      </div>
      <div className="footer__base">
        <div className="container">
          <p>
            © {new Date().getFullYear()} Compañía de Teatro UCB · Tecnologías Web I (SIS-214) · Proyecto académico
          </p>
          <p className="footer__lema">✦ Donde el telón se abre y la magia comienza ✦</p>
        </div>
      </div>
    </footer>
  );
}
