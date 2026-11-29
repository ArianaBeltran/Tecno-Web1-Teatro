import { useState } from 'react';
import { Link } from 'react-router-dom';
import { descargarTicketPdf } from '../../services/pdf.js';
import { esPasada, fechaLarga } from '../../utils/fechas.js';
import { formatearBs, rutaPublica } from '../../utils/texto.js';

const ETIQUETAS = { confirmada: 'Confirmada', cancelada: 'Cancelada', realizada: 'Función realizada' };

/** Entrada digital de una reserva en "Mis entradas", con descarga en PDF. */
export default function TicketCard({ ticket, alCancelar }) {
  const [generando, setGenerando] = useState(false);
  const realizada = ticket.estado === 'confirmada' && esPasada(ticket.fechaFuncion);
  const estado = realizada ? 'realizada' : ticket.estado;

  const descargar = async () => {
    setGenerando(true);
    try {
      await descargarTicketPdf(ticket);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <article className={`ticket ticket--${estado}`}>
      {ticket.obraSlug && (
        <Link to={`/cartelera/${ticket.obraSlug}`} className="ticket__poster" tabIndex={-1} aria-hidden="true">
          <img src={rutaPublica(`/media/${ticket.obraSlug}-poster-sm.jpg`)} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
        </Link>
      )}
      <div className="ticket__cuerpo">
        <p className="ticket__codigo">{ticket.codigo}</p>
        <h2 className="ticket__obra">{ticket.obraNombre}</h2>
        <p className="ticket__datos">
          🗓️ <time dateTime={ticket.fechaFuncion}>{fechaLarga(ticket.fechaFuncion)}</time>
        </p>
        <p className="ticket__datos">📍 {ticket.sala}</p>
        <p className="ticket__datos">💺 Butacas: {ticket.asientos.join(', ')}</p>
        <p className="ticket__datos">👤 A nombre de: {ticket.nombre}</p>
        <p className="ticket__total">Total: {formatearBs(ticket.total)}</p>
        <p className={`etiqueta etiqueta--${estado}`}>{ETIQUETAS[estado]}</p>
        <div className="ticket__acciones">
          <button type="button" className="btn btn--chico" onClick={descargar} disabled={generando}>
            {generando ? 'Generando…' : '⬇ Descargar PDF'}
          </button>
          {estado === 'confirmada' && alCancelar && (
            <button type="button" className="btn btn--outline btn--chico" onClick={() => alCancelar(ticket)}>
              Cancelar
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
