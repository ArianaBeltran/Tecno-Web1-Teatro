import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Página no encontrada');
  return (
    <section className="section section--noche no-encontrada">
      <div className="container">
        <p className="no-encontrada__codigo" aria-hidden="true">
          404
        </p>
        <h1 className="section__title">Telón cerrado</h1>
        <p className="section__intro">Esta función no existe o ya salió de cartelera.</p>
        <Link className="btn" to="/">
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
